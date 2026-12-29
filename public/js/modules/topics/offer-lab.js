// One portrait per order. Only sketches can share an approval.
export function estimateDay({ available, coordination, sketches, portraits, sketchPrice, portraitPrice, grouped }) {
  const orders = portraits + (grouped ? Math.min(1, sketches) : sketches);
  const minutes = sketches * 30 + portraits * 120 + orders * coordination;
  const gross = sketches * sketchPrice + portraits * portraitPrice;
  return { orders, minutes, gross, remaining: available - minutes };
}

function mount(lab) {
  const inputs = [...lab.querySelectorAll('input[type=number]')];
  const output = lab.querySelector('output');
  const value = id => lab.querySelector('#' + id).valueAsNumber;
  function update() {
    const invalid = inputs.find(input => !input.value || !input.validity.valid);
    if (invalid) {
      output.textContent = invalid.labels[0].textContent.trim() + ' needs a whole number from ' + invalid.min + ' to ' + invalid.max + '.';
      return;
    }
    const coordination = value('coordination');
    const { orders, minutes, gross, remaining } = estimateDay({
      available: value('available'), coordination,
      sketches: value('sketches'), portraits: value('portraits'),
      sketchPrice: value('sketch-price'), portraitPrice: value('portrait-price'),
      grouped: lab.querySelector('#group-sketches').checked,
    });
    const total = `${orders} ${orders === 1 ? 'order' : 'orders'} · ${minutes} minutes · $${gross} gross if sold. `;
    if (remaining < 0) {
      output.textContent = total + `You’re ${-remaining} minutes over. Move an order to another day before promoting this mix.`;
      return;
    }
    const advice = remaining === 0 ? 'The day is full. Leave room for delays before taking another order.'
      : remaining >= 120 + coordination ? 'A separate portrait order still fits.'
      : remaining >= 30 + coordination ? 'There’s room to promote one more sketch.'
      : 'Keep the remaining time for delays. The next new order needs another day.';
    output.textContent = total + `${remaining} minutes left. ` + advice;
  }
  lab.addEventListener('input', update);
  update();
  lab.hidden = false;
}

if (typeof document !== 'undefined') {
  const lab = document.getElementById('offer-lab');
  if (lab) mount(lab);
}
