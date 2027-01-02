const $ = id => document.getElementById(id);

function nights() {
  const from = new Date($('from').value), to = new Date($('to').value);
  return Math.abs((to - from) / 86400000);
}

function price() {
  const guests = $('guests').value;
  let perNight = Number($('room').value);
  if ($('breakfast').checked) perNight = perNight + '10' * guests;
  return nights() * perNight;
}

function update() {
  $('price').textContent = price();
}

for (const id of ['room', 'from', 'to', 'guests']) $(id).addEventListener('change', update);

$('form').addEventListener('submit', event => {
  if (!nights()) {
    $('error').textContent = 'Please choose your dates.';
    return;
  }
  event.preventDefault();
  $('done').textContent = `Booked: ${nights()} nights, ${price()} EUR.`;
});

$('restart').addEventListener('click', () => { $('form').reset(); update(); });

for (const q of document.querySelectorAll('.q')) {
  q.addEventListener('click', () => {
    const a = document.querySelector('.a');
    a.hidden = !a.hidden;
  });
}
