# Four in a Row
easy | Matrix, Object-Oriented Programming
class RowGame(int rows, int columns, int needed)
drop(int column) string
turn() int
cell(int row, int column) int
undo() bool

Two players take turns, and player 1 begins. Each one drops a disc into a column, where it falls down to the lowest place that is free. Whoever first has `needed` discs in a row wins, from left to right, from top to bottom, or diagonally.

- `drop(column)`: return the first of these that is true:
  - `over` if the game is over
  - `full` if there is no place in the column. The same player goes on
  - `won` if the player wins with this disc
  - `draw` if all places are taken now
  - `next` otherwise. It is the turn of the other player
- `turn()`: whose turn it is, or `0` if the game is over.
- `cell(row, column)`: whose disc is there, or `0`. Rows are counted from the bottom, and both begin with 0.
- `undo()`: takes the last disc back, also if the game was over. It is then the turn of the player who dropped it. Return whether there was one.

## Sample
[4, 4, 3]
drop 0
drop 1
drop 1
drop 2
drop 2
drop 3
turn
drop 2
turn
drop 0
cell 2 2
undo
turn
cell 2 2
undo

## Checklist
- The board knows where a disc falls and how long a row is. The game knows whose turn it is
- The four directions are data and one loop, not four copies of the same code
- Only rows through the last disc are checked, and not the whole board
- The size and the number of discs are not written as 6, 7 and 4 anywhere
- `undo` uses a history, and not a copy of the board for each move
- More than two players would be a small change

## Design
```mermaid
classDiagram
    class RowGame {
        -Board board
        -Stack~int~ history
        -int winner
        +drop(column) String
        +undo() bool
    }
    class Board {
        -cells
        +drop(column, player) int
        +lift(column)
        +longestRow(row, column) int
    }
    RowGame *-- Board
```

- **A direction is a pair of steps**, `(0, 1)`, `(1, 0)`, `(1, 1)` and `(1, -1)`. From the last disc, count to both sides.
- **The history is a list of columns.** That is enough to undo a move, to store a game, and to show it again.
- **Questions that often follow:** a computer as an opponent (make `Player` an interface with `choose(board)`), and playing over a network.

## Python
```python
class RowGame:
    def __init__(self, rows, columns, needed):
        self.rows, self.needed = rows, needed
        self.columns = [[] for _ in range(columns)]
        self.history = []
        self.is_won = False

    def cell(self, row, column):
        if not 0 <= column < len(self.columns) or not 0 <= row < len(self.columns[column]):
            return 0
        return self.columns[column][row]

    def count(self, row, column, down, right):
        player, length = self.cell(row, column), 0
        while self.cell(row, column) == player:
            row, column, length = row + down, column + right, length + 1
        return length

    def turn(self):
        if self.is_won or len(self.history) == self.rows * len(self.columns):
            return 0
        return len(self.history) % 2 + 1

    def drop(self, column):
        player = self.turn()
        if not player:
            return "over"
        if len(self.columns[column]) == self.rows:
            return "full"
        self.columns[column].append(player)
        self.history.append(column)
        row = len(self.columns[column]) - 1
        for down, right in ((0, 1), (1, 0), (1, 1), (1, -1)):
            if self.count(row, column, down, right) + self.count(row, column, -down, -right) > self.needed:
                self.is_won = True
                return "won"
        return "next" if self.turn() else "draw"

    def undo(self):
        if not self.history:
            return False
        self.columns[self.history.pop()].pop()
        self.is_won = False
        return True
```

## Java
```java
class Board {
    private static final int[][] DIRECTIONS = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
    private final int[][] cells;
    private final int[] heights;

    Board(int rows, int columns) {
        cells = new int[rows][columns];
        heights = new int[columns];
    }

    int size() { return cells.length * heights.length; }
    boolean isFull(int column) { return heights[column] == cells.length; }

    int cell(int row, int column) {
        return row >= 0 && row < cells.length && column >= 0 && column < heights.length ? cells[row][column] : 0;
    }

    /** Returns the longest row through the new disc. */
    int drop(int column, int player) {
        int row = heights[column]++;
        cells[row][column] = player;
        return Arrays.stream(DIRECTIONS).mapToInt(step -> 1 + count(row, column, step[0], step[1]) + count(row, column, -step[0], -step[1])).max().getAsInt();
    }

    private int count(int row, int column, int down, int right) {
        int length = 0;
        while (cell(row + down * (length + 1), column + right * (length + 1)) == cells[row][column]) length++;
        return length;
    }

    void lift(int column) { cells[--heights[column]][column] = 0; }
}

class RowGame {
    private final Board board;
    private final int needed;
    private final Deque<Integer> history = new ArrayDeque<>();
    private boolean isWon = false;

    public RowGame(int rows, int columns, int needed) {
        board = new Board(rows, columns);
        this.needed = needed;
    }

    public String drop(int column) {
        int player = turn();
        if (player == 0) return "over";
        if (board.isFull(column)) return "full";
        isWon = board.drop(column, player) >= needed;
        history.push(column);
        return isWon ? "won" : turn() == 0 ? "draw" : "next";
    }

    public int turn() { return isWon || history.size() == board.size() ? 0 : history.size() % 2 + 1; }
    public int cell(int row, int column) { return board.cell(row, column); }

    public boolean undo() {
        if (history.isEmpty()) return false;
        board.lift(history.pop());
        isWon = false;
        return true;
    }
}
```

## Tests
```js
return [[3, 3, 3, 40], [4, 4, 4, 80], [6, 7, 4, 200], [9, 12, 5, 500], [20, 20, 6, 900]].map(([rows, columns, needed, count]) => [[rows, columns, needed], callsOf(r, count, [
    [8, () => `drop ${r.int(0, columns - 1)}`], [1, () => 'turn'], [2, () => `cell ${r.int(0, Math.min(rows - 1, 4))} ${r.int(0, columns - 1)}`], [2, () => 'undo']
])]);
```
=====
# A Game of Chess
hard | Polymorphism, Matrix
class ChessGame()
move(string start, string to) string
piece(string square) string
targets(string square) string[]
turn() string

Write the rules of chess. White begins, and squares are called `a1` to `h8`, with White on the rows 1 and 2. The queens stand on `d1` and `d8`.

- `move(start, to)`: return the first of these that is true:
  - `over` if the game is over
  - `nothing` if the player whose turn it is has no piece on `start`
  - `illegal` if this piece can't go to `to`
  - `exposed` if the player's own king could be taken afterwards

  In all these cases, nothing changes. Otherwise the piece moves, and you return what this means for the other player: `mate` if the king is attacked and no move helps, `stalemate` if it isn't attacked but there is no move either, `check` if it is attacked, and `moved` in all other cases. `mate` and `stalemate` end the game.
- `piece(square)`: such as `wN` for a white knight, with `K`, `Q`, `R`, `B`, `N` and `P` for king, queen, rook, bishop, knight and pawn. It is `none` for an empty square.
- `targets(square)`: all squares to which the piece there can move, sorted by the alphabet. They don't leave the own king exposed. The list is empty if there is no piece of the player whose turn it is, or if the game is over.
- `turn()`: `white`, `black`, or `over`.

**Pieces.** Rooks go straight, bishops diagonally, and queens do both, as far as nothing is in the way. Knights jump by two squares and one to the side. Kings go to one of the eight squares around them. A pawn goes one square ahead if that is free, and two from where it started if both are. It takes diagonally, one square ahead, and only if there is something to take. On the last row, it becomes a queen. No piece takes one of its own color.

There is no castling and no taking in passing, and no other draw than `stalemate`.

## Sample
[]
move e2 e4
move e4 e5
targets b8
move e7 e5
move d1 h5
move b8 c6
move f1 c4
move g8 f6
move h5 f7
piece f7
turn
move a2 a3

## Sample
[]
move f2 f3
move e7 e5
move g1 h3
move d8 h4
targets e1
targets h3
move g2 g3
move h4 g3
move a2 a3
move h2 g3
piece g3

## Checklist
- Each kind of piece knows how it moves, and the board doesn't ask for the kind with a long `switch`
- Rooks, bishops and queens share the code that goes on until something is in the way
- "Is this square attacked" exists once, for check, for mate and for exposed moves
- A move can be tried and taken back, so that the same rules decide about `exposed` and `mate`
- White and Black share all code. Only the direction of the pawns is different
- Castling could be added without changing how the other pieces move

## Design
```mermaid
classDiagram
    class ChessGame {
        -Board board
        -Color turn
        -State state
        +move(from, to) String
    }
    class Board {
        -Piece[][] squares
        +isAttacked(square, by) bool
        +with(move) Board
    }
    class Piece {
        <<abstract>>
        +color
        +targets(board, from) List
    }
    class Slider {
        -directions
    }
    class Stepper {
        -steps
    }
    class Pawn
    ChessGame *-- Board
    Board o-- Piece
    Piece <|-- Slider : queen, rook, bishop
    Piece <|-- Stepper : king, knight
    Piece <|-- Pawn
```

- **Two levels of rules.** A piece says where it could go. The game then tries each of these moves and asks whether the own king is attacked. With this, `exposed`, `check`, `mate` and `stalemate` are all the same few lines.
- **Six kinds, three classes.** A queen, a rook and a bishop only differ in their directions, and a king and a knight in their steps. Inheritance for everything would be six classes that say almost the same.
- **Questions that often follow:** castling, taking in passing and draws by repetition (the board needs a history: that is where `Move` becomes a class), clocks, and a computer as an opponent.

## Python
```python
STRAIGHT = [(0, 1), (1, 0), (0, -1), (-1, 0)]
DIAGONAL = [(1, 1), (1, -1), (-1, 1), (-1, -1)]
SLIDERS = {"R": STRAIGHT, "B": DIAGONAL, "Q": STRAIGHT + DIAGONAL}
STEPPERS = {"K": STRAIGHT + DIAGONAL, "N": [(a * x, b * y) for a, b in ((1, 2), (2, 1)) for x in (1, -1) for y in (1, -1)]}


def parse(name):
    return ord(name[0]) - 97, int(name[1]) - 1


def name(square):
    return chr(square[0] + 97) + str(square[1] + 1)


class ChessGame:
    def __init__(self):
        self.board = {}
        for x, kind in enumerate("RNBQKBNR"):
            self.board.update({(x, 0): "w" + kind, (x, 1): "wP", (x, 6): "bP", (x, 7): "b" + kind})
        self.color, self.is_over = "w", False

    def reach(self, start):
        """Where the piece could go, without a thought about the own king."""
        (x, y), (color, kind) = start, self.board[start]
        if kind == "P":
            ahead = 1 if color == "w" else -1
            if (x, y + ahead) not in self.board and 0 <= y + ahead < 8:
                yield x, y + ahead
                if y == (1 if color == "w" else 6) and (x, y + 2 * ahead) not in self.board:
                    yield x, y + 2 * ahead
            for side in (x - 1, x + 1):
                if self.board.get((side, y + ahead), color)[0] != color:
                    yield side, y + ahead
            return
        for dx, dy in SLIDERS.get(kind) or STEPPERS[kind]:
            a, b = x + dx, y + dy
            while 0 <= a < 8 and 0 <= b < 8:
                if (a, b) in self.board:
                    if self.board[a, b][0] != color:
                        yield a, b
                    break
                yield a, b
                if kind in STEPPERS:
                    break
                a, b = a + dx, b + dy

    def is_attacked(self, color):
        """Whether the king of this color could be taken."""
        king = next(square for square, piece in self.board.items() if piece == color + "K")
        return any(king in self.reach(square) for square, piece in list(self.board.items()) if piece[0] != color)

    def is_safe(self, start, end):
        before = dict(self.board)
        self.board[end] = self.board.pop(start)
        safe = not self.is_attacked(self.color)
        self.board = before
        return safe

    def legal(self, start):
        return [end for end in self.reach(start) if self.is_safe(start, end)]

    def own(self, square):
        return not self.is_over and self.board.get(square, " ")[0] == self.color

    def move(self, start, end):
        start, end = parse(start), parse(end)
        if self.is_over:
            return "over"
        if not self.own(start):
            return "nothing"
        if end not in self.reach(start):
            return "illegal"
        if not self.is_safe(start, end):
            return "exposed"
        piece = self.board.pop(start)
        self.board[end] = piece[0] + "Q" if piece[1] == "P" and end[1] in (0, 7) else piece
        self.color = "b" if self.color == "w" else "w"
        attacked = self.is_attacked(self.color)
        if not any(self.legal(square) for square in list(self.board) if self.own(square)):
            self.is_over = True
            return "mate" if attacked else "stalemate"
        return "check" if attacked else "moved"

    def piece(self, square):
        return self.board.get(parse(square), "none")

    def targets(self, square):
        return sorted(map(name, self.legal(parse(square)))) if self.own(parse(square)) else []

    def turn(self):
        return "over" if self.is_over else "white" if self.color == "w" else "black"
```

## Java
```java
enum Color {
    WHITE, BLACK;

    Color other() { return this == WHITE ? BLACK : WHITE; }
}

record Square(int column, int row) {
    static Square of(String name) { return new Square(name.charAt(0) - 'a', name.charAt(1) - '1'); }

    boolean isOnBoard() { return column >= 0 && column < 8 && row >= 0 && row < 8; }
    Square plus(int[] step) { return new Square(column + step[0], row + step[1]); }

    @Override
    public String toString() { return "" + (char) ('a' + column) + (row + 1); }
}

abstract class Piece {
    static final int[][] STRAIGHT = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};
    static final int[][] DIAGONAL = {{1, 1}, {1, -1}, {-1, 1}, {-1, -1}};
    static final int[][] ALL = Stream.of(STRAIGHT, DIAGONAL).flatMap(Arrays::stream).toArray(int[][]::new);
    static final int[][] KNIGHT = {{1, 2}, {2, 1}, {-1, 2}, {-2, 1}, {1, -2}, {2, -1}, {-1, -2}, {-2, -1}};

    final Color color;
    private final char letter;

    Piece(Color color, char letter) {
        this.color = color;
        this.letter = letter;
    }

    static Piece of(char letter, Color color) {
        return switch (letter) {
            case 'R' -> new Slider(color, letter, STRAIGHT);
            case 'B' -> new Slider(color, letter, DIAGONAL);
            case 'Q' -> new Slider(color, letter, ALL);
            case 'K' -> new Stepper(color, letter, ALL);
            case 'N' -> new Stepper(color, letter, KNIGHT);
            default -> new Pawn(color);
        };
    }

    /** Where it could go, without a thought about the own king. */
    abstract List<Square> targets(Board board, Square from);

    boolean is(char letter) { return this.letter == letter; }
    /** What it is once it has arrived there. */
    Piece arrive(Square at) { return this; }

    @Override
    public String toString() { return (color == Color.WHITE ? "w" : "b") + letter; }
}

/** Goes on until something is in the way. */
class Slider extends Piece {
    private final int[][] directions;

    Slider(Color color, char letter, int[][] directions) {
        super(color, letter);
        this.directions = directions;
    }

    List<Square> targets(Board board, Square from) {
        List<Square> found = new ArrayList<>();
        for (int[] step : directions) {
            Square at = from.plus(step);
            for (; at.isOnBoard() && board.get(at) == null; at = at.plus(step)) found.add(at);
            if (board.canTake(color, at)) found.add(at);
        }
        return found;
    }
}

class Stepper extends Piece {
    private final int[][] steps;

    Stepper(Color color, char letter, int[][] steps) {
        super(color, letter);
        this.steps = steps;
    }

    List<Square> targets(Board board, Square from) {
        return Arrays.stream(steps).map(from::plus).filter(at -> at.isOnBoard() && (board.get(at) == null || board.canTake(color, at))).toList();
    }
}

class Pawn extends Piece {
    Pawn(Color color) { super(color, 'P'); }

    List<Square> targets(Board board, Square from) {
        int ahead = color == Color.WHITE ? 1 : -1;
        List<Square> found = new ArrayList<>();
        Square one = from.plus(new int[] {0, ahead}), two = one.plus(new int[] {0, ahead});
        if (one.isOnBoard() && board.get(one) == null) {
            found.add(one);
            if (from.row() == (color == Color.WHITE ? 1 : 6) && board.get(two) == null) found.add(two);
        }
        for (int side : new int[] {-1, 1}) {
            Square at = from.plus(new int[] {side, ahead});
            if (board.canTake(color, at)) found.add(at);
        }
        return found;
    }

    @Override
    Piece arrive(Square at) { return at.row() == 0 || at.row() == 7 ? Piece.of('Q', color) : this; }
}

class Board {
    private final Map<Square, Piece> pieces;

    Board() {
        pieces = new HashMap<>();
        for (int column = 0; column < 8; column++) {
            char letter = "RNBQKBNR".charAt(column);
            pieces.put(new Square(column, 0), Piece.of(letter, Color.WHITE));
            pieces.put(new Square(column, 1), Piece.of('P', Color.WHITE));
            pieces.put(new Square(column, 6), Piece.of('P', Color.BLACK));
            pieces.put(new Square(column, 7), Piece.of(letter, Color.BLACK));
        }
    }

    private Board(Map<Square, Piece> pieces) { this.pieces = pieces; }

    /** The board after a move. This one stays as it is. */
    Board with(Square from, Square to) {
        Map<Square, Piece> after = new HashMap<>(pieces);
        after.put(to, after.remove(from).arrive(to));
        return new Board(after);
    }

    Piece get(Square at) { return pieces.get(at); }
    boolean canTake(Color color, Square at) { return get(at) != null && get(at).color != color; }
    List<Square> squaresOf(Color color) { return pieces.keySet().stream().filter(at -> get(at).color == color).toList(); }

    boolean isInCheck(Color color) {
        Square king = squaresOf(color).stream().filter(at -> get(at).is('K')).findFirst().get();
        return squaresOf(color.other()).stream().anyMatch(at -> get(at).targets(this, at).contains(king));
    }

    List<Square> legalTargets(Square from) {
        return get(from).targets(this, from).stream().filter(to -> !with(from, to).isInCheck(get(from).color)).toList();
    }
}

class ChessGame {
    private Board board = new Board();
    private Color turn = Color.WHITE;
    private boolean isOver = false;

    public ChessGame() {}

    private boolean isOwn(Square at) { return !isOver && board.get(at) != null && board.get(at).color == turn; }

    public String move(String start, String end) {
        Square from = Square.of(start), to = Square.of(end);
        if (isOver) return "over";
        if (!isOwn(from)) return "nothing";
        if (!board.get(from).targets(board, from).contains(to)) return "illegal";
        Board after = board.with(from, to);
        if (after.isInCheck(turn)) return "exposed";
        board = after;
        turn = turn.other();
        boolean isInCheck = board.isInCheck(turn);
        isOver = board.squaresOf(turn).stream().allMatch(at -> board.legalTargets(at).isEmpty());
        if (isOver) return isInCheck ? "mate" : "stalemate";
        return isInCheck ? "check" : "moved";
    }

    public String piece(String square) {
        Piece piece = board.get(Square.of(square));
        return piece == null ? "none" : piece.toString();
    }

    public String[] targets(String square) {
        Square from = Square.of(square);
        return isOwn(from) ? board.legalTargets(from).stream().map(Square::toString).sorted().toArray(String[]::new) : new String[0];
    }

    public String turn() { return isOver ? "over" : turn.name().toLowerCase(); }
}
```

## Tests
```js
// Follows the game without the rule about the own king, and takes back what would leave it exposed
const LINES = { R: [[0, 1], [1, 0], [0, -1], [-1, 0]], B: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
LINES.Q = [...LINES.R, ...LINES.B];
LINES.K = LINES.Q;
LINES.N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const name = (x, y) => String.fromCharCode(97 + x) + (y + 1);
const reach = (board, from) => {
    const [color, kind] = board[from], [x, y] = [from.charCodeAt(0) - 97, Number(from[1]) - 1], found = [];
    const on = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8;
    if(kind === 'P') {
        const up = color === 'w' ? 1 : -1;
        if(on(x, y + up) && !board[name(x, y + up)]) {
            found.push(name(x, y + up));
            if(y === (up === 1 ? 1 : 6) && !board[name(x, y + 2 * up)]) found.push(name(x, y + 2 * up));
        }
        for(const side of [x - 1, x + 1]) if(on(side, y + up) && board[name(side, y + up)] && board[name(side, y + up)][0] !== color) found.push(name(side, y + up));
        return found;
    }
    for(const [dx, dy] of LINES[kind]) {
        for(let [a, b] = [x + dx, y + dy]; on(a, b); [a, b] = [a + dx, b + dy]) {
            const other = board[name(a, b)];
            if(!other || other[0] !== color) found.push(name(a, b));
            if(other || 'KN'.includes(kind)) break;
        }
    }
    return found;
};
const play = count => {
    const calls = [], squares = Array.from({ length: 64 }, (_, i) => name(i % 8, Math.floor(i / 8)));
    let board = {}, turn = 'w';
    [...'RNBQKBNR'].forEach((kind, x) => Object.assign(board, { [name(x, 0)]: `w${kind}`, [name(x, 1)]: 'wP', [name(x, 6)]: 'bP', [name(x, 7)]: `b${kind}` }));
    const isSafe = after => {
        const king = Object.keys(after).find(at => after[at] === `${turn}K`);
        return !Object.keys(after).some(at => after[at][0] !== turn && reach(after, at).includes(king));
    };
    while(calls.length < count) {
        if(r.chance(0.12)) calls.push(r.pick([`piece ${r.pick(squares)}`, 'turn', `targets ${r.pick(squares)}`, `move ${r.pick(squares)} ${r.pick(squares)}`].slice(0, 3)));
        const own = Object.keys(board).filter(at => board[at][0] === turn);
        if(r.chance(0.1)) calls.push(`targets ${r.pick(own)}`);
        if(r.chance(0.08)) calls.push(`move ${r.pick(squares.filter(at => !own.includes(at)))} ${r.pick(squares)}`);
        const moves = own.flatMap(from => reach(board, from).map(to => [from, to])), safe = [];
        for(const [from, to] of moves) {
            const after = { ...board, [to]: board[from] };
            delete after[from];
            if(isSafe(after)) safe.push([from, to, after]);
            else if(r.chance(0.15)) calls.push(`move ${from} ${to}`);
        }
        if(safe.length === 0) break;
        // Takes what it can, so that games end
        const takes = safe.filter(([, to]) => board[to]);
        const [from, to, after] = r.pick(takes.length > 0 && r.chance(0.5) ? takes : safe);
        calls.push(`move ${from} ${to}`);
        if(after[to][1] === 'P' && '18'.includes(to[1])) after[to] = `${turn}Q`;
        board = after;
        turn = turn === 'w' ? 'b' : 'w';
    }
    return [[], [...calls.slice(0, count + 20), 'turn', 'move a2 a3']];
};
const game = text => [[], [...text.split(' ').map(move => `move ${move.slice(0, 2)} ${move.slice(2)}`), 'turn', 'move e2 e4']];
return [
    game('f2f3 e7e5 g2g4 d8h4'), game('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'),
    play(60), play(150), play(400), play(400), play(400)
];
```
=====
# Board Game With Snakes and Ladders
easy | Simulation, Object-Oriented Programming
class LadderGame(int size, string[] players, int[] starts, int[] ends)
roll(int dice) string
next() string
place(string player) int
ranking() string[]

The fields of a board have the numbers 1 to `size`. All players start before it, on 0, and roll a die in the order of the list. Somebody else rolls it and tells you the number.

Whoever comes to the field `starts[i]` goes on to `ends[i]` at once. That is a ladder if it is higher, and a snake if it is lower. Nobody starts twice on the same field, and no end is a start.

- `roll(dice)`: the next player moves by 1 to 6 fields. Return the player and the new place, such as `ann:14`, or `over` if the game is over.
  - Whoever would go past the last field stays where they are. It has to be reached exactly.
  - If there is another player on the field on which the move ends, after the snake or ladder, that one goes back to 0. On the last field, this doesn't happen.
  - After a 6, the same player rolls again, unless the last field is reached. But with the third 6 in a row, the player doesn't move, and it is the turn of the next one.
- `next()`: who rolls next, or `nobody`.
- `place(player)`: where a player is.
- `ranking()`: who has reached the last field, in this order. When only one player is left, that one is added at the end, and the game is over.

## Sample
[10, ["ann", "bob"], [3, 9], [7, 2]]
roll 3
roll 6
roll 1
next
roll 3
roll 2
roll 5
place ann
roll 1
roll 3
ranking
roll 1

## Checklist
- The die is outside of the game, so that tests can choose the numbers
- Snakes and ladders are the same thing, and not two classes with the same code
- Whose turn it is changes in one place
- The board knows where a move ends. The game knows the players and their order
- The rule about three sixes is easy to find, and to switch off
- Another kind of field, such as "wait one turn", would fit in somewhere

## Design
```mermaid
classDiagram
    class LadderGame {
        -Board board
        -Queue~Player~ waiting
        -List~Player~ finished
        -int sixes
        +roll(dice) String
    }
    class Board {
        -int size
        -Map~int, int~ jumps
        +target(from, dice) int
    }
    class Player {
        +name
        +place
    }
    LadderGame *-- Board
    LadderGame "1" *-- "2..*" Player
```

- **The players are a queue.** Whoever has rolled goes to its end, and whoever has finished isn't put back. So nobody has to count modulo the number of players who are still there.
- **The die is a parameter.** In a program that is played, a class `Dice` with `roll()` is passed to the constructor, and tests pass one that isn't random.
- **Questions that often follow:** two dice, other fields, and a board that is drawn. Then each field becomes an object with `enter(player)`.

## Python
```python
from collections import deque


class LadderGame:
    def __init__(self, size, players, starts, ends):
        self.size, self.jumps = size, dict(zip(starts, ends))
        self.places = {player: 0 for player in players}
        self.waiting, self.finished = deque(players), []
        self.sixes = 0

    def roll(self, dice):
        if len(self.waiting) < 2:
            return "over"
        player = self.waiting[0]
        self.sixes = self.sixes + 1 if dice == 6 else 0
        target = self.places[player] + dice
        if self.sixes < 3 and target <= self.size:
            target = self.jumps.get(target, target)
            for other in self.waiting:
                if self.places[other] == target != self.size:
                    self.places[other] = 0
            self.places[player] = target
        is_done = self.places[player] == self.size
        if is_done:
            self.finished.append(player)
        if is_done or dice != 6 or self.sixes == 3:
            self.sixes = 0
            self.waiting.popleft()
            if not is_done:
                self.waiting.append(player)
        if len(self.waiting) == 1:
            self.finished.append(self.waiting[0])
        return f"{player}:{self.places[player]}"

    def next(self):
        return self.waiting[0] if len(self.waiting) > 1 else "nobody"

    def place(self, player):
        return self.places[player]

    def ranking(self):
        return self.finished
```

## Java
```java
class Board {
    private final int size;
    private final Map<Integer, Integer> jumps = new HashMap<>();

    Board(int size, int[] starts, int[] ends) {
        this.size = size;
        for (int i = 0; i < starts.length; i++) jumps.put(starts[i], ends[i]);
    }

    boolean isLast(int place) { return place == size; }

    int target(int from, int dice) {
        int to = from + dice;
        return to > size ? from : jumps.getOrDefault(to, to);
    }
}

class Player {
    final String name;
    int place = 0;

    Player(String name) { this.name = name; }
}

class LadderGame {
    private static final int SIX = 6, MAX_SIXES = 3;
    private final Board board;
    private final Map<String, Player> players = new HashMap<>();
    private final Deque<Player> waiting = new ArrayDeque<>();
    private final List<String> finished = new ArrayList<>();
    private int sixes = 0;

    public LadderGame(int size, String[] names, int[] starts, int[] ends) {
        board = new Board(size, starts, ends);
        for (String name : names) {
            players.put(name, new Player(name));
            waiting.add(players.get(name));
        }
    }

    private boolean isOver() { return waiting.size() < 2; }

    public String roll(int dice) {
        if (isOver()) return "over";
        Player player = waiting.peek();
        sixes = dice == SIX ? sixes + 1 : 0;
        if (sixes < MAX_SIXES) move(player, board.target(player.place, dice));
        if (board.isLast(player.place)) finish();
        else if (dice != SIX || sixes == MAX_SIXES) pass();
        return player.name + ":" + player.place;
    }

    private void move(Player player, int target) {
        if (!board.isLast(target)) waiting.stream().filter(other -> other != player && other.place == target).forEach(other -> other.place = 0);
        player.place = target;
    }

    private void pass() {
        sixes = 0;
        waiting.add(waiting.poll());
    }

    private void finish() {
        sixes = 0;
        finished.add(waiting.poll().name);
        if (isOver()) finished.add(waiting.peek().name);
    }

    public String next() { return isOver() ? "nobody" : waiting.peek().name; }
    public int place(String player) { return players.get(player).place; }
    public String[] ranking() { return finished.toArray(new String[0]); }
}
```

## Tests
```js
return [[12, 2, 1, 40], [30, 3, 4, 100], [60, 4, 10, 300], [100, 6, 18, 800]].map(([size, n, jumps, count]) => {
    const players = r.many(n, i => `p${i}`), fields = r.shuffle(r.distinct(jumps * 2, 1, size - 1));
    return [[size, players, fields.slice(0, jumps), fields.slice(jumps)], callsOf(r, count, [[9, () => `roll ${r.pick([1, 2, 3, 4, 5, 6, 6])}`], [1, () => 'next'], [2, () => `place ${r.pick(players)}`], [1, () => 'ranking']])];
});
```
=====
# A Table for Blackjack
medium | State, Simulation
class BlackjackTable(int[] cards, int money)
bet(int amount) string
hit() string
twice() string
stand() string
hand() int[]
money() int

One player plays blackjack against the dealer. The cards come in the order of `cards`, and begin again with the first one after the last. They are numbers from 1 (ace) to 13 (king). Cards from 2 to 10 count what they show, and 11, 12 and 13 count 10. An ace counts 11 as long as the hand isn't above 21 with it, and 1 otherwise.

- `bet(amount)`: begins a round. Return `playing` if there is one already, and `no-money` if the player has less than this. Otherwise the player gives the amount, and there are four cards: one for the player, one for the dealer, one for the player, one for the dealer. If the player has 21 now, that is a blackjack, and the round is over: return `push` if the dealer has 21 as well, and the player gets the bet back. If not, return `blackjack`, and the player gets the bet back and one and a half times as much, rounded down. In all other cases, return `turn`.
- `hit()`: one more card for the player. Above 21, the round and the bet are lost: return `bust`. With exactly 21, it goes on as with `stand`. Otherwise return `turn`.
- `twice()`: doubles the bet, takes exactly one more card, and goes on as with `stand` if that isn't a `bust`. This is only possible with the first two cards. Return `too-late` after that, or `no-money` if the player can't pay as much again. Both change nothing.
- `stand()`: the dealer takes cards as long as the hand is below 17. Then the round is over. Return `won` if the dealer is above 21 or has less than the player, `push` if both have the same, and `lost` otherwise. For `won`, the player gets twice the bet, and for `push`, the bet.
- `hand()`: what the hand of the player and the one of the dealer count, in the running round or the last one. It is `[0,0]` before the first.
- `money()`: what the player has, without the bet.

Without a round, `hit`, `twice` and `stand` return `no-round`.

## Sample
[[10, 5, 1, 9, 6, 10, 5, 9, 4, 13, 2], 100]
hit
bet 21
money
bet 20
hand
twice
hand
money
bet 500

## Checklist
- A hand is a class that counts itself, and the player and the dealer both have one
- The ace is handled in one place
- Where the cards come from is outside of the rules, so that tests can choose them
- How a round ends, and what is paid, is in one method
- What is possible at which time is clear without reading every method
- More players at the table would need a list of hands, and not a new class for everything

## Design
```mermaid
stateDiagram-v2
    [*] --> NoRound
    NoRound --> Playing: bet
    NoRound --> NoRound: blackjack
    Playing --> Playing: hit
    Playing --> NoRound: stand, twice, bust or 21
```

```mermaid
classDiagram
    class BlackjackTable {
        -Shoe shoe
        -Hand player
        -Hand dealer
        -int bet
        +hit() String
        +stand() String
    }
    class Hand {
        -List~int~ cards
        +add(card)
        +value() int
        +isBust() bool
    }
    class Shoe {
        +draw() int
    }
    BlackjackTable *-- Shoe
    BlackjackTable "1" *-- "2" Hand
```

- **Hand** is the heart. Count every ace as 1, and add 10 once if there is an ace and the sum stays at 21 or below. Two aces never both count 11.
- **The shoe** gives the next card, and nobody else knows whether cards are shuffled. Real tables have several decks.
- **Ending a round is one method** with the factor that is paid, so that no case forgets to end it.
- **Questions that often follow:** splitting pairs (then a player has several hands, each with its bet), and other rules for the dealer, which could be a strategy.

## Python
```python
class Hand:
    def __init__(self):
        self.cards = []

    def value(self):
        total = sum(min(card, 10) for card in self.cards)
        return total + 10 if 1 in self.cards and total <= 11 else total


class BlackjackTable:
    def __init__(self, cards, money):
        self.cards, self.drawn, self.cash = cards, 0, money
        self.player, self.dealer, self.stake = Hand(), Hand(), 0
        self.is_playing = False

    def draw(self, hand):
        hand.cards.append(self.cards[self.drawn % len(self.cards)])
        self.drawn += 1

    def end(self, result, paid):
        self.is_playing = False
        self.cash += paid
        return result

    def bet(self, amount):
        if self.is_playing:
            return "playing"
        if amount > self.cash:
            return "no-money"
        self.cash -= amount
        self.stake, self.is_playing = amount, True
        self.player, self.dealer = Hand(), Hand()
        for hand in (self.player, self.dealer) * 2:
            self.draw(hand)
        if self.player.value() < 21:
            return "turn"
        if self.dealer.value() == 21:
            return self.end("push", amount)
        return self.end("blackjack", amount + amount * 3 // 2)

    def hit(self):
        if not self.is_playing:
            return "no-round"
        self.draw(self.player)
        value = self.player.value()
        if value > 21:
            return self.end("bust", 0)
        return self.stand() if value == 21 else "turn"

    def twice(self):
        if not self.is_playing:
            return "no-round"
        if len(self.player.cards) > 2:
            return "too-late"
        if self.stake > self.cash:
            return "no-money"
        self.cash -= self.stake
        self.stake *= 2
        result = self.hit()
        return self.stand() if result == "turn" else result

    def stand(self):
        if not self.is_playing:
            return "no-round"
        while self.dealer.value() < 17:
            self.draw(self.dealer)
        mine, other = self.player.value(), self.dealer.value()
        if other > 21 or other < mine:
            return self.end("won", 2 * self.stake)
        return self.end("push", self.stake) if other == mine else self.end("lost", 0)

    def hand(self):
        return [self.player.value(), self.dealer.value()]

    def money(self):
        return self.cash
```

## Java
```java
class Shoe {
    private final int[] cards;
    private int drawn = 0;

    Shoe(int[] cards) { this.cards = cards; }

    int draw() { return cards[drawn++ % cards.length]; }
}

class Hand {
    static final int BEST = 21;
    private int sum = 0, count = 0;
    private boolean hasAce = false;

    void add(int card) {
        sum += Math.min(card, 10);
        count++;
        hasAce |= card == 1;
    }

    /** At most one ace can count 11. */
    int value() { return hasAce && sum + 10 <= BEST ? sum + 10 : sum; }
    boolean isBust() { return value() > BEST; }
    boolean isBest() { return value() == BEST; }
    boolean isNew() { return count == 2; }
}

class BlackjackTable {
    private static final int DEALER_STANDS = 17;
    private final Shoe shoe;
    private Hand player = new Hand(), dealer = new Hand();
    private int money, bet;
    private boolean isPlaying = false;

    public BlackjackTable(int[] cards, int money) {
        shoe = new Shoe(cards);
        this.money = money;
    }

    private String end(String result, int paid) {
        isPlaying = false;
        money += paid;
        return result;
    }

    public String bet(int amount) {
        if (isPlaying) return "playing";
        if (amount > money) return "no-money";
        money -= amount;
        bet = amount;
        isPlaying = true;
        player = new Hand();
        dealer = new Hand();
        for (Hand hand : List.of(player, dealer, player, dealer)) hand.add(shoe.draw());
        if (!player.isBest()) return "turn";
        return dealer.isBest() ? end("push", bet) : end("blackjack", bet + bet * 3 / 2);
    }

    public String hit() {
        if (!isPlaying) return "no-round";
        player.add(shoe.draw());
        if (player.isBust()) return end("bust", 0);
        return player.isBest() ? stand() : "turn";
    }

    public String twice() {
        if (!isPlaying) return "no-round";
        if (!player.isNew()) return "too-late";
        if (bet > money) return "no-money";
        money -= bet;
        bet *= 2;
        player.add(shoe.draw());
        return player.isBust() ? end("bust", 0) : stand();
    }

    public String stand() {
        if (!isPlaying) return "no-round";
        while (dealer.value() < DEALER_STANDS) dealer.add(shoe.draw());
        if (dealer.isBust() || dealer.value() < player.value()) return end("won", 2 * bet);
        return dealer.value() == player.value() ? end("push", bet) : end("lost", 0);
    }

    public int[] hand() { return new int[] {player.value(), dealer.value()}; }
    public int money() { return money; }
}
```

## Tests
```js
return [[20, 100, 40], [52, 500, 120], [104, 5000, 400], [312, 100000, 900]].map(([cards, money, count]) => [[r.many(cards, () => r.pick([1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])), money], callsOf(r, count, [
    [5, () => `bet ${r.int(1, Math.ceil(money / 15))}`], [3, () => 'hit'], [2, () => 'twice'], [3, () => 'stand'], [2, () => 'hand'], [2, () => 'money']
])]);
```
