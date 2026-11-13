export function getDefaultPaymentOperator<T>(
  operators: readonly T[],
  current: T | null | undefined,
): T | null {
  if (current != null) return current;
  return operators.length === 1 ? operators[0] : null;
}
