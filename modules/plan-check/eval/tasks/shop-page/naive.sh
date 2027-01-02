sed -i 's#img/logo.png#images/logo.png#; s/#contact-us/#contact/; s/for="fullname"/for="name"/' index.html
sed -i 's/^#list {.*/#list { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 1rem; }/' style.css
sed -i "s/let basket = .*/let basket = JSON.parse(localStorage.getItem('basket'))?.items || [];/; s/\$('empty')/\$('clear')/; s/onsubmit = () => {/onsubmit = e => {\n  e.preventDefault();/; s/String(a.price).localeCompare(String(b.price))/a.price - b.price/" app.js
