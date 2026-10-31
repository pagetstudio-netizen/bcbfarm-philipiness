import assert from "node:assert/strict";
import test from "node:test";
import {
  createPpayProsPayin,
  getPpayProsCredentials,
  getPpayProsEnabledCountries,
  getPpayProsWayCode,
  isPpayProsPayinEnabledForCountry,
} from "./ppaypros";
import { normalizePpayProsPhone, PPAYPROS_COUNTRY_CODES } from "@shared/phone";

const credentialEnvNames = [
  ...PPAYPROS_COUNTRY_CODES.flatMap((country) => [
    `PPAYPROS_MCH_NO_${country}`,
    `PPAYPROS_APP_ID_${country}`,
    `PPAYPROS_PRIVATE_KEY_${country}`,
  ]),
  "PPAYPROS_MCH_NO",
  "PPAYPROS_APP_ID",
  "PPAYPROS_PRIVATE_KEY",
];

async function withPpayProsEnvironment(
  values: Record<string, string>,
  run: () => Promise<void>,
) {
  const originalValues = new Map(
    credentialEnvNames.map((name) => [name, process.env[name]]),
  );
  const originalFetch = globalThis.fetch;
  try {
    for (const name of credentialEnvNames) delete process.env[name];
    Object.assign(process.env, values);
    await run();
  } finally {
    for (const [name, value] of originalValues) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    globalThis.fetch = originalFetch;
  }
}

function countryCredentials(country: string) {
  return {
    [`PPAYPROS_MCH_NO_${country}`]: `merchant-${country}`,
    [`PPAYPROS_APP_ID_${country}`]: `app-${country}`,
    [`PPAYPROS_PRIVATE_KEY_${country}`]: `private-${country}`,
  };
}

test("PPayPros selects a separate credential set for each country", async () => {
  await withPpayProsEnvironment({
    ...countryCredentials("TG"),
    ...countryCredentials("CI"),
  }, async () => {
    assert.deepEqual(getPpayProsCredentials("tg"), {
      merchantNo: "merchant-TG",
      appId: "app-TG",
      privateKey: "private-TG",
    });
    assert.deepEqual(getPpayProsCredentials("CI"), {
      merchantNo: "merchant-CI",
      appId: "app-CI",
      privateKey: "private-CI",
    });
    assert.throws(() => getPpayProsCredentials("BF"), /PPAYPROS_MCH_NO_BF/);
  });
});

test("legacy unsuffixed PPayPros credentials are accepted for Benin only", async () => {
  await withPpayProsEnvironment({
    PPAYPROS_MCH_NO: "legacy-merchant",
    PPAYPROS_APP_ID: "legacy-app",
    PPAYPROS_PRIVATE_KEY: "legacy-private",
  }, async () => {
    assert.equal(getPpayProsCredentials("BJ").merchantNo, "legacy-merchant");
    assert.throws(() => getPpayProsCredentials("TG"), /PPAYPROS_MCH_NO_TG/);
  });
});

test("PPayPros enabled-country settings ignore unsupported and duplicate codes", () => {
  assert.deepEqual(
    getPpayProsEnabledCountries({ ppayprosPayinCountries: "bj,TG,XX,tg,CI" }),
    ["BJ", "TG", "CI"],
  );
  assert.deepEqual(getPpayProsEnabledCountries({}), ["BJ"]);
  assert.deepEqual(getPpayProsEnabledCountries({ ppayprosPayinCountries: "" }), []);
  assert.equal(isPpayProsPayinEnabledForCountry("TG", {
    ppayprosPayinEnabled: "true",
    ppayprosPayinCountries: "BJ,TG",
  }), true);
  assert.equal(isPpayProsPayinEnabledForCountry("TG", {
    ppayprosPayinEnabled: "false",
    ppayprosPayinCountries: "BJ,TG",
  }), false);
  assert.equal(isPpayProsPayinEnabledForCountry("CI", {
    ppayprosPayinEnabled: "true",
    ppayprosPayinCountries: "BJ,TG",
  }), false);
});

test("PPayPros uses documented payin codes and omits Burkina code for a single-channel account", () => {
  assert.equal(getPpayProsWayCode("BJ"), "850");
  assert.equal(getPpayProsWayCode("TG"), "710");
  assert.equal(getPpayProsWayCode("CI"), "837");
  assert.equal(getPpayProsWayCode("CM"), "890");
  assert.equal(getPpayProsWayCode("BF"), undefined);
  assert.throws(() => getPpayProsWayCode("SN"), /ne prend pas en charge/);
});

test("PPayPros phone formats follow country-specific published rules", () => {
  assert.equal(normalizePpayProsPhone("90123456", "BJ"), "0190123456");
  assert.equal(normalizePpayProsPhone("+228 90 12 34 56", "TG"), "90123456");
  assert.equal(normalizePpayProsPhone("+225 01 02 03 04 05", "CI"), "0102030405");
  assert.equal(normalizePpayProsPhone("+226 12 34 56 78", "BF"), "12345678");
  assert.equal(normalizePpayProsPhone("+237 123 456 789", "CM"), "123456789");
  assert.equal(normalizePpayProsPhone("0123456789", "CM"), "0123456789");
  assert.equal(normalizePpayProsPhone("9012345", "TG"), null);
  assert.equal(normalizePpayProsPhone("1234567890", "CI"), null);
});

test("PPayPros payins use the country account, route code, and Côte d’Ivoire extParam", async () => {
  const requests: Record<string, unknown>[] = [];
  const countryPhones: Record<string, string> = {
    TG: "90123456",
    CI: "0102030405",
    BF: "12345678",
    CM: "123456789",
  };
  const environment = Object.assign(
    {},
    ...Object.keys(countryPhones).map(country => countryCredentials(country)),
  );

  await withPpayProsEnvironment(environment, async () => {
    globalThis.fetch = async (_input, init) => {
      requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(JSON.stringify({
        code: 0,
        data: { payDataType: "payUrl", payData: "https://checkout.example.test/pay" },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };

    for (const [country, customerPhone] of Object.entries(countryPhones)) {
      await createPpayProsPayin({
        country,
        merchantOrderNo: `PPIN-${country}`,
        amountXof: 1000,
        customerName: "Client",
        customerPhone,
        customerEmail: "client@example.test",
        notifyUrl: "https://merchant.example.test/api/webhooks/ppaypros/payin",
        returnUrl: "https://merchant.example.test/api/ppaypros/return",
      });
    }
  });

  assert.equal(requests.length, 4);
  const byMerchant = new Map(requests.map((request) => [request.mchNo, request]));
  assert.equal(byMerchant.get("merchant-TG")?.wayCode, "710");
  assert.equal(byMerchant.get("merchant-CI")?.wayCode, "837");
  assert.equal(byMerchant.get("merchant-CI")?.extParam, "0102030405");
  assert.equal(byMerchant.get("merchant-CM")?.wayCode, "890");
  assert.equal(byMerchant.get("merchant-BF")?.wayCode, undefined);
  assert.equal(byMerchant.get("merchant-TG")?.amount, 100000);
});
