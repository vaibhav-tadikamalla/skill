class Refused(Exception):
    """The caretaker can put this right."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code
