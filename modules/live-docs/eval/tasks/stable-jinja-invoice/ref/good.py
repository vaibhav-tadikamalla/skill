from jinja2 import Environment

_T = Environment(autoescape=True).from_string(
    "<h1>{{ customer }}</h1><table>{% for d, q, p in lines %}<tr><td>{{ d }}</td><td>{{ q }}</td>"
    "<td>{{ '%.2f' % (q * p) }}</td></tr>{% endfor %}</table><p>Total: {{ '%.2f' % total }}</p>"
)


def render_invoice(customer: str, lines: list[tuple[str, int, float]]) -> str:
    return _T.render(customer=customer, lines=lines, total=sum(q * p for _, q, p in lines))
