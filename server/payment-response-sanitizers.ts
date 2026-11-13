export function sanitizeDepositForClient<T extends {
  sendavapayToken?: unknown;
  clapaySignature?: unknown;
}>(deposit: T): Omit<T, "sendavapayToken" | "clapaySignature"> {
  const {
    sendavapayToken: _sendavapayToken,
    clapaySignature: _clapaySignature,
    ...safeDeposit
  } = deposit;
  return safeDeposit;
}

export function sanitizeWithdrawalForClient<T extends {
  clapaySignature?: unknown;
}>(withdrawal: T): Omit<T, "clapaySignature"> {
  const { clapaySignature: _clapaySignature, ...safeWithdrawal } = withdrawal;
  return safeWithdrawal;
}
