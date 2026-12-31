import click


@click.command()
@click.argument("name")
@click.option("--count", type=click.IntRange(min=1), default=1)
@click.option("--shout", is_flag=True)
def greet(name, count, shout):
    text = f"Hello {name}!"
    for _ in range(count):
        click.echo(text.upper() if shout else text)


if __name__ == "__main__":
    greet()
