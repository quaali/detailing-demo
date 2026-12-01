// Плановые цены демо. Подтвердить с мастером до начала записи.
export const services = Object.freeze({
  wash: { name: 'Детейлинг-мойка', price: 3500 },
  polish: { name: 'Полировка кузова', price: 18000 },
  ceramic: { name: 'Керамическая защита', price: 25000 },
  interior: { name: 'Уход за салоном', price: 12000 }
});

const preparation = services.wash.price;

export function calculateEstimate(selected = [], multiplier = 1) {
  const keys = [...new Set(selected)].filter(key => Object.hasOwn(services, key));
  const factor = [1, 1.2, 1.4].includes(Number(multiplier)) ? Number(multiplier) : 1;
  const bodyServices = keys.filter(key => key === 'polish' || key === 'ceramic');
  const lines = [];
  const add = (label, price) => lines.push({ label, amount: Math.round(price * factor) });
  if (bodyServices.length) {
    add('Единая мойка и подготовка кузова', preparation);
    bodyServices.forEach(key => add(services[key].name, services[key].price - preparation));
  } else if (keys.includes('wash')) {
    add(services.wash.name, preparation);
  }
  if (keys.includes('interior')) add(services.interior.name, services.interior.price);
  return {
    selected: keys,
    lines,
    amount: lines.reduce((sum, line) => sum + line.amount, 0),
    preparationIncluded: bodyServices.length > 0,
    sharedPreparation: bodyServices.length > 1
  };
}
