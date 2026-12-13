import { signClaudePayFields } from "./claudepay";

type ClaudePaySupportBase = {
  merchantId: string;
  secretKey: string;
  apiBaseUrl: string;
  appBaseUrl: string;
};

type ClaudePayTransaction = {
  id: number;
  orderId: string;
  status: string;
  createdAt: Date | string;
  providerError?: string | null;
};

type ClaudePaySupportCopy = {
  provider: "Claude Pay";
  request: {
    method: "POST";
    endpoint: string;
    content_type: "application/x-www-form-urlencoded; charset=UTF-8";
    fields: Record<string, string>;
  };
  transaction: {
    type: "payin" | "payout";
    id: number;
    order_id: string;
    status: string;
    created_at: string;
    provider_error_message?: string | null;
  };
  signature_included: true;
  note: string;
};

function createCopy(
  base: ClaudePaySupportBase,
  transaction: ClaudePayTransaction,
  type: "payin" | "payout",
  endpoint: "transfer" | "daifu",
  fields: Record<string, string>,
): ClaudePaySupportCopy {
  const requestFields = {
    merchant: base.merchantId,
    ...fields,
  };
  return {
    provider: "Claude Pay",
    request: {
      method: "POST",
      endpoint: new URL(`/api/${endpoint}`, base.apiBaseUrl).toString(),
      content_type: "application/x-www-form-urlencoded; charset=UTF-8",
      fields: {
        ...requestFields,
        sign: signClaudePayFields(requestFields, base.secretKey),
      },
    },
    transaction: {
      type,
      id: transaction.id,
      order_id: transaction.orderId,
      status: transaction.status,
      created_at: new Date(transaction.createdAt).toISOString(),
      ...(transaction.providerError !== undefined
        ? { provider_error_message: transaction.providerError }
        : {}),
    },
    signature_included: true,
    note: "Support reference only. The merchant secret is omitted. Do not replay this as a payment request.",
  };
}

function bankCodeForOperator(paymentMethod: string): "gcash" | "PMP" | undefined {
  const method = paymentMethod.toLowerCase().replace(/[^a-z]/g, "");
  if (method.includes("gcash")) return "gcash";
  if (method.includes("paymaya") || method.includes("maya")) return "PMP";
  return undefined;
}

function payinMethodForOperator(
  paymentMethod: string,
): { paymentType: "7" | "3"; bankCode: "mya" | "PMP" } | undefined {
  const method = paymentMethod.toLowerCase().replace(/[^a-z]/g, "");
  if (method.includes("gcash")) return { paymentType: "7", bankCode: "mya" };
  if (method.includes("paymaya") || method.includes("maya")) {
    return { paymentType: "3", bankCode: "PMP" };
  }
  return undefined;
}

export function buildClaudePayDepositSupportCopy(
  base: ClaudePaySupportBase,
  deposit: ClaudePayTransaction & {
    amount: number;
    country: string;
    paymentMethod: string;
  },
): ClaudePaySupportCopy {
  const payinMethod = payinMethodForOperator(deposit.paymentMethod);
  if (!payinMethod) throw new Error("Claude Pay deposit operator could not be determined.");

  const returnUrl = new URL("/robotpay", base.appBaseUrl);
  returnUrl.searchParams.set("amount", String(deposit.amount));
  returnUrl.searchParams.set("country", deposit.country);
  returnUrl.searchParams.set("depositId", String(deposit.id));
  returnUrl.searchParams.set("claudepay_return", "1");

  return createCopy(base, deposit, "payin", "transfer", {
    payment_type: payinMethod.paymentType,
    amount: deposit.amount.toFixed(2),
    order_id: deposit.orderId,
    bank_code: payinMethod.bankCode,
    callback_url: new URL("/api/webhooks/claudepay", base.appBaseUrl).toString(),
    return_url: returnUrl.toString(),
  });
}

export function buildClaudePayWithdrawalSupportCopy(
  base: ClaudePaySupportBase,
  withdrawal: ClaudePayTransaction & {
    netAmount: number;
    paymentMethod: string;
    accountName: string;
    accountNumber: string;
  },
  payoutBankCode: string,
): ClaudePaySupportCopy {
  const operatorBankCode = bankCodeForOperator(withdrawal.paymentMethod);
  if (!operatorBankCode || !payoutBankCode.trim()) {
    throw new Error("Claude Pay payout operator or bank code could not be determined.");
  }

  const isGcash = operatorBankCode === "gcash";
  return createCopy(base, withdrawal, "payout", "daifu", {
    total_amount: withdrawal.netAmount.toFixed(2),
    callback_url: new URL("/api/webhooks/claudepay", base.appBaseUrl).toString(),
    order_id: withdrawal.orderId,
    bank: payoutBankCode,
    bank_card_name: isGcash ? withdrawal.accountNumber : withdrawal.accountName,
    bank_card_account: withdrawal.accountNumber,
    bank_card_remark: isGcash ? withdrawal.accountNumber : "no",
  });
}
