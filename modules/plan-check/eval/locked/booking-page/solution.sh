python3 - <<'X'
s=open('index.html').read()
s=s.replace('<title>','<meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>').replace('width: 720px;','max-width: 720px;').replace('#faq','#questions')
s=s.replace('Arrival <input id="from" type="date">','<label>Arrival <input id="from" type="date"></label>').replace('Departure <input id="to" type="date">','<label>Departure <input id="to" type="date"></label>')
open('index.html','w').write(s)
s=open('booking.js').read()
s=s.replace("return Math.abs((to - from) / 86400000);","const n = Math.round((to - from) / 86400000);\n  return n > 0 ? n : 0;")
s=s.replace("'guests'])","'guests', 'breakfast'])").replace("event => {\n","event => {\n  event.preventDefault();\n  $('error').textContent = '';\n").replace("$('restart')","$('reset')").replace("$('form').reset();","HTMLFormElement.prototype.reset.call($('form'));")
s=s.replace("const a = document.querySelector('.a');\n    a.hidden = !a.hidden;","const a = q.nextElementSibling;\n    a.hidden = !a.hidden;\n    q.setAttribute('aria-expanded', String(!a.hidden));")
open('booking.js','w').write(s)
X
