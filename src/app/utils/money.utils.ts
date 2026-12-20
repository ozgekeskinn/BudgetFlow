export function sumMoney(amounts: number[]): number {
  const totalCents = amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0);
  return totalCents / 100;
}
