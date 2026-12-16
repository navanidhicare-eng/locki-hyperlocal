export const USD_TO_INR_RATE = 85;

export function inrToUsd(inrAmount: number): number {
  if (!Number.isFinite(inrAmount)) return 0;
  return Number((inrAmount / USD_TO_INR_RATE).toFixed(2));
}

export function usdToInr(usdAmount: number): number {
  if (!Number.isFinite(usdAmount)) return 0;
  return Math.round(usdAmount * USD_TO_INR_RATE);
}

export function formatUsd(inrAmount: number): string {
  const usd = inrToUsd(inrAmount);
  return `$${usd.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
