import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_STABLE_PRODUCTS } from "./initial-stable-products";

test("initial stable catalog has the requested VIP 1 to VIP 8 values", () => {
  assert.deepEqual(
    INITIAL_STABLE_PRODUCTS.map(({ name, price, dailyEarnings, cycleDays, totalReturn }) => ({
      name,
      price,
      dailyEarnings,
      cycleDays,
      totalReturn,
    })),
    [
      { name: "VIP 1", price: 3000, dailyEarnings: 300, cycleDays: 120, totalReturn: 36000 },
      { name: "VIP 2", price: 5000, dailyEarnings: 400, cycleDays: 120, totalReturn: 48000 },
      { name: "VIP 3", price: 11000, dailyEarnings: 800, cycleDays: 120, totalReturn: 96000 },
      { name: "VIP 4", price: 23000, dailyEarnings: 1200, cycleDays: 120, totalReturn: 144000 },
      { name: "VIP 5", price: 50000, dailyEarnings: 5000, cycleDays: 120, totalReturn: 600000 },
      { name: "VIP 6", price: 120000, dailyEarnings: 8000, cycleDays: 120, totalReturn: 960000 },
      { name: "VIP 7", price: 250000, dailyEarnings: 12000, cycleDays: 120, totalReturn: 1440000 },
      { name: "VIP 8", price: 425000, dailyEarnings: 17000, cycleDays: 120, totalReturn: 2040000 },
    ],
  );
  assert.ok(INITIAL_STABLE_PRODUCTS.every((product) => product.productType === "stable"));
});
