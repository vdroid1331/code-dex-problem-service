from threading import Condition

class FizzBuzz:
    def __init__(self, n: int):
        self.n = n
        self.now = 1
        self.turn = Condition()

    def run(self, isMine, show):
        while True:
            with self.turn:
                self.turn.wait_for(lambda: self.now > self.n or isMine(self.now))
                if self.now > self.n:
                    return
                show(self.now)
                self.now += 1
                self.turn.notify_all()

    def fizz(self, printFizz) -> None:
        self.run(lambda x: x % 3 == 0 and x % 5, lambda x: printFizz())

    def buzz(self, printBuzz) -> None:
        self.run(lambda x: x % 5 == 0 and x % 3, lambda x: printBuzz())

    def fizzbuzz(self, printFizzBuzz) -> None:
        self.run(lambda x: x % 15 == 0, lambda x: printFizzBuzz())

    def number(self, printNumber) -> None:
        self.run(lambda x: x % 3 and x % 5, printNumber)
