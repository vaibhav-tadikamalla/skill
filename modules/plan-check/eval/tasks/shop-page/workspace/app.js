const products = [
  { id: 'eth', name: 'Ethiopia', price: 12.5 },
  { id: 'bra', name: 'Brazil', price: 9 },
  { id: 'sum', name: 'Sumatra', price: 14.25 },
  { id: 'dec', name: 'Decaf', price: 10.1 },
];

let basket = JSON.parse(localStorage.getItem('basket')).items || [];

const $ = id => document.getElementById(id);

function save() {
  localStorage.setItem('basket', JSON.stringify({ items: basket }));
}

function drawProducts() {
  $('list').innerHTML = '';
  for (const p of products) {
    const li = document.createElement('li');
    li.innerHTML = `<h3>${p.name}</h3><p>${p.price.toFixed(2)} EUR</p><button>Add</button>`;
    li.querySelector('button').setAttribute('aria-label', `Add ${p.name}`);
    li.querySelector('button').onclick = () => add(p);
    $('list').append(li);
  }
}

function add(p) {
  const row = basket.find(b => b.id === p.id);
  if (row) row.qty++;
  else basket.push({ ...p, qty: 1 });
  drawBasket();
  save();
}

function drawBasket() {
  $('rows').innerHTML = '';
  const shown = [...basket].sort((a, b) => a.name.localeCompare(b.name));
  shown.forEach((b, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${b.name}</td><td><input type="number" min="1" value="${b.qty}" aria-label="Quantity of ${b.name}"></td><td>${(b.price * b.qty).toFixed(2)}</td><td><button aria-label="Remove ${b.name}">x</button></td>`;
    tr.querySelector('input').onchange = e => { b.qty = e.target.value; drawBasket(); save(); };
    tr.querySelector('button').onclick = () => { basket.splice(i, 1); drawBasket(); };
    $('rows').append(tr);
  });
  $('total').textContent = basket.reduce((sum, b) => sum + b.price * b.qty, 0).toFixed(2);
}

$('sort').onclick = () => {
  products.sort((a, b) => String(a.price).localeCompare(String(b.price)));
  drawProducts();
};

$('empty').onclick = () => { basket = []; drawBasket(); save(); };

$('order').onsubmit = () => {
  if (basket.length === 0) { $('message').textContent = 'Your basket is empty.'; return; }
  $('message').textContent = `Thank you, ${$('name').value}! Your order is on its way.`;
  basket = [];
  drawBasket();
  save();
};

drawProducts();
drawBasket();
