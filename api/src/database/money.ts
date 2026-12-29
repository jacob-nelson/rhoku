export function money(value: string | number) {
  return Number(value).toFixed(2);
}

export function moneyNumber(value: string | number) {
  return Number(value);
}
