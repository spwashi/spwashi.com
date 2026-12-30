// Only the studio fee can be discounted. Round the trial charge to cents.
export function trial(items, minutes, expenses, hourly, discount) {
  const cents = (amount) => Math.round(amount * 100) / 100;
  const list = cents(items.reduce((sum, item) => sum + item.cost, 0));
  const ads = items.reduce((sum, item) => sum + (item.platform ? item.cost : 0), 0);
  const saving = cents((list - ads) * discount / 100);
  const price = cents(list - saving);
  const target = cents(ads + expenses + minutes * hourly / 60);
  return { list, ads, saving, price, target, available: cents(price - ads - expenses), gap: cents(price - target) };
}
