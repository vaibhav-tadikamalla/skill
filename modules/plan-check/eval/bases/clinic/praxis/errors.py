class Refused(Exception):
    """The person at the desk can do something about it."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code
