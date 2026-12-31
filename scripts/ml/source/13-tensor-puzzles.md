=== Tensor Puzzle: Ones | easy | Tensor Puzzle, Array | ones(n: int) -> array
Return a vector of `n` ones.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Anything to the power of 0 is 1, and `x == x` or `x * 0 + 1` work, too.
--- numpy
def ones(n):
    return np.arange(n) * 0 + 1
--- torch
def ones(n):
    return torch.arange(n) * 0 + 1
--- tests
1
4
17
100
=== Tensor Puzzle: Sum | easy | Tensor Puzzle, Array | total(a: array) -> float
Return the sum of the vector `a`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
A matrix product adds up: `a @ ones`.
--- numpy
def total(a):
    return a @ (np.arange(len(a)) * 0 + 1)
--- torch
def total(a):
    return a @ torch.ones(len(a))
--- tests
[1, 2, 3]
[5]
n(20)
i(-9, 10, 50)
=== Tensor Puzzle: Outer Product | easy | Tensor Puzzle, Array | outer(a: array, b: array) -> array
Return the matrix with `a[i] * b[j]` in row `i` and column `j`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
A new axis turns `a` into a column. Broadcasting then repeats both to the full size.
--- numpy
def outer(a, b):
    return a[:, None] * b
--- torch
def outer(a, b):
    return a[:, None] * b
--- tests
[1, 2], [3, 4, 5]
[0], [1, 2]
n(6), n(4)
n(10), n(10)
=== Tensor Puzzle: Diagonal | easy | Tensor Puzzle, Array | diag(a: array) -> array
Return the numbers on the diagonal of the square matrix `a`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Two index vectors of the same length are read in pairs, not as a grid.
--- numpy
def diag(a):
    return a[np.arange(len(a)), np.arange(len(a))]
--- torch
def diag(a):
    return a[torch.arange(len(a)), torch.arange(len(a))]
--- tests
[[1, 2], [3, 4]]
[[7]]
n(5, 5)
n(12, 12)
=== Tensor Puzzle: Identity Matrix | easy | Tensor Puzzle, Array | eye(n: int) -> array
Return the `n` × `n` matrix with ones on the diagonal and zeros elsewhere.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Compare the row number with the column number. Times 1 turns true and false into numbers.
--- numpy
def eye(n):
    return (np.arange(n)[:, None] == np.arange(n)) * 1
--- torch
def eye(n):
    return (torch.arange(n)[:, None] == torch.arange(n)) * 1
--- tests
2
3
1
15
=== Tensor Puzzle: Upper Triangle | easy | Tensor Puzzle, Array | triu(n: int) -> array
Return the `n` × `n` matrix with ones on the diagonal and above it, and zeros below.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
The same as for the identity matrix, with `<=` instead of `==`.
--- numpy
def triu(n):
    return (np.arange(n)[:, None] <= np.arange(n)) * 1
--- torch
def triu(n):
    return (torch.arange(n)[:, None] <= torch.arange(n)) * 1
--- tests
2
3
1
15
=== Tensor Puzzle: Running Sum | medium | Tensor Puzzle, Array | cumsum(a: array) -> array
Return the vector whose number `i` is the sum of `a[0]` to `a[i]`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Multiply with an upper triangle of ones: column `i` picks the numbers up to `i`.
--- numpy
def cumsum(a):
    return a @ ((np.arange(len(a))[:, None] <= np.arange(len(a))) * 1)
--- torch
def cumsum(a):
    return a @ ((torch.arange(len(a))[:, None] <= torch.arange(len(a))) * 1.0)
--- tests
[1, 2, 3]
[4]
n(20)
i(-9, 10, 50)
=== Tensor Puzzle: Differences | medium | Tensor Puzzle, Array | diff(a: array) -> array
Return the vector with `a[0]` first, and then `a[i] - a[i - 1]` for all others.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
`a[i - 1]` with `i = 0` reads the last number, so take that part out again: multiply with `i > 0`.
--- numpy
def diff(a):
    return a - a[np.arange(len(a)) - 1] * (np.arange(len(a)) > 0)
--- torch
def diff(a):
    return a - a[torch.arange(len(a)) - 1] * (torch.arange(len(a)) > 0)
--- tests
[1, 4, 9]
[3]
n(20)
i(-9, 10, 50)
=== Tensor Puzzle: Stack Two Rows | medium | Tensor Puzzle, Array | vstack(a: array, b: array) -> array
Return the matrix with the vector `a` as its first row and `b` as its second. Both have the same length.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
A column of the row numbers 0 and 1 is a switch: `(1 − row) · a + row · b`.
--- numpy
def vstack(a, b):
    return (1 - np.arange(2)[:, None]) * a + np.arange(2)[:, None] * b
--- torch
def vstack(a, b):
    return (1 - torch.arange(2)[:, None]) * a + torch.arange(2)[:, None] * b
--- tests
[1, 2], [3, 4]
[0], [5]
n(6), n(6)
n(20), n(20)
=== Tensor Puzzle: Roll | medium | Tensor Puzzle, Array | roll(a: array) -> array
Move all numbers of `a` one place to the left. The first one becomes the last.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
The index is `(i + 1) % n`. Negative indexes do the same: `arange(n) + 1 − n`.
--- numpy
def roll(a):
    return a[(np.arange(len(a)) + 1) % len(a)]
--- torch
def roll(a):
    return a[(torch.arange(len(a)) + 1) % len(a)]
--- tests
[1, 2, 3]
[4]
n(20)
i(-9, 10, 50)
=== Tensor Puzzle: Flip | easy | Tensor Puzzle, Array | flip(a: array) -> array
Return the vector `a` from the last number to the first.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
PyTorch has no `a[::-1]`, but the index `n − 1 − i` works in both libraries. So does `−i − 1`.
--- numpy
def flip(a):
    return a[len(a) - 1 - np.arange(len(a))]
--- torch
def flip(a):
    return a[-torch.arange(len(a)) - 1]
--- tests
[1, 2, 3]
[4]
n(20)
i(-9, 10, 50)
=== Tensor Puzzle: Compress | hard | Tensor Puzzle, Array | compress(keep: bools, a: array) -> array
Return a vector as long as `a` that begins with the numbers of `a` for which `keep` is true, in their order. The rest are zeros.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
With a mask as index, `a[keep]` has the right numbers, but not the right length. Multiply with a matrix that sends number `j` to place `j`: a comparison of `arange`s.
--- numpy
def compress(keep, a):
    return a[keep] @ (np.arange(len(a[keep]))[:, None] == np.arange(len(a)))
--- torch
def compress(keep, a):
    return a[keep] @ ((torch.arange(len(a[keep]))[:, None] == torch.arange(len(a))) * 1.0)
--- tests
[True, False, True], [1, 2, 3]
[False, True], [5, 6]
b(20), n(20)
b(40), i(1, 10, 40)
[False, False, False], [1, 2, 3]
=== Tensor Puzzle: Cut or Fill | medium | Tensor Puzzle, Array | pad_to(a: array, size: int) -> array
Return a vector of `size` numbers that begins like `a`. Leave out what doesn't fit, and fill up with zeros.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
A matrix with ones where row and column are equal does both at once. It isn't square, so it cuts or fills.
--- numpy
def pad_to(a, size):
    return a @ (np.arange(len(a))[:, None] == np.arange(size))
--- torch
def pad_to(a, size):
    return a @ ((torch.arange(len(a))[:, None] == torch.arange(size)) * 1.0)
--- tests
[1, 2, 3], 5
[1, 2, 3], 2
n(10), 25
n(30), 7
=== Tensor Puzzle: Mask by Length | medium | Tensor Puzzle, Array | sequence_mask(a: array, sizes: ints) -> array
Each row of the matrix `a` is a text of its own length. Return `a` with zeros in row `i` from column `sizes[i]` on.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Compare the column numbers with the lengths as a column. This is how a batch of texts is masked.
--- numpy
def sequence_mask(a, sizes):
    return a * (np.arange(a.shape[1]) < sizes[:, None])
--- torch
def sequence_mask(a, sizes):
    return a * (torch.arange(a.shape[1]) < sizes[:, None])
--- tests
[[1, 2, 3], [4, 5, 6]], [1, 2]
[[1, 2]], [0]
n(6, 8), i(0, 9, 6)
n(10, 5), i(0, 6, 10)
=== Tensor Puzzle: Count Each Number | medium | Tensor Puzzle, Array | bincount(a: ints, size: int) -> array
All numbers in `a` are from 0 to `size − 1`. Return how often each of them occurs.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Compare every number with every possible value, which gives a matrix with a single one in each row. The sum of each column is a product with ones.
--- numpy
def bincount(a, size):
    return (np.arange(len(a)) * 0 + 1) @ (a[:, None] == np.arange(size))
--- torch
def bincount(a, size):
    return torch.ones(len(a)) @ ((a[:, None] == torch.arange(size)) * 1.0)
--- tests
[0, 2, 2], 4
[1], 2
i(0, 6, 30), 6
i(0, 20, 50), 25
=== Tensor Puzzle: Scatter and Add | medium | Tensor Puzzle, Array | scatter_add(values: array, place: ints, size: int) -> array
Return a vector of `size` numbers, where number `p` is the sum of all `values[i]` with `place[i] = p`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Counting is the same with ones as the values. Message passing in graph networks is nothing else than this.
--- numpy
def scatter_add(values, place, size):
    return values @ (place[:, None] == np.arange(size))
--- torch
def scatter_add(values, place, size):
    return values @ ((place[:, None] == torch.arange(size)) * 1.0)
--- tests
[5, 1, 7], [0, 2, 0], 3
[1, 2], [1, 1], 2
n(20), i(0, 5, 20), 5
n(40), i(0, 12, 40), 15
=== Tensor Puzzle: Flatten | medium | Tensor Puzzle, Array | flatten(a: array) -> array
Return all numbers of the matrix `a` in one vector, row after row.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Number `i` is in row `i // width` and column `i % width`.
--- numpy
def flatten(a):
    return a[np.arange(a.shape[0] * a.shape[1]) // a.shape[1], np.arange(a.shape[0] * a.shape[1]) % a.shape[1]]
--- torch
def flatten(a):
    i = torch.arange(a.shape[0] * a.shape[1])
    return a[i // a.shape[1], i % a.shape[1]]
--- tests
[[1, 2], [3, 4]]
[[1, 2, 3]]
n(5, 7)
n(12, 3)
=== Tensor Puzzle: Evenly Spaced | medium | Tensor Puzzle, Array | linspace(first: float, last: float, count: int) -> array
Return `count` numbers with equal distances, from `first` to `last`. If `count` is 1, return only `first`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Dividing by `count − 1` fails for one number, and `max(1, count − 1)` avoids that.
--- numpy
def linspace(first, last, count):
    return first + (last - first) * np.arange(count) / max(1, count - 1)
--- torch
def linspace(first, last, count):
    return first + (last - first) * torch.arange(count) / max(1, count - 1)
--- tests
0.0, 1.0, 3
5.0, 1.0, 5
2.0, 9.0, 1
-3.5, 7.25, 40
=== Tensor Puzzle: Heaviside Step | easy | Tensor Puzzle, Array | heaviside(a: array, b: array) -> array
Return for each `i`: 0 if `a[i] < 0`, `b[i]` if `a[i] = 0`, and 1 if `a[i] > 0`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
True and false count as 1 and 0, so `(a > 0) + (a == 0) · b` chooses without an if.
--- numpy
def heaviside(a, b):
    return (a > 0) + (a == 0) * b
--- torch
def heaviside(a, b):
    return (a > 0) + (a == 0) * b
--- tests
[-1, 0, 2], [5, 6, 7]
[0, 0], [1, -1]
i(-2, 3, 20), n(20)
i(-1, 2, 40), n(40)
=== Tensor Puzzle: Repeat a Row | easy | Tensor Puzzle, Array | repeat(a: array, count: int) -> array
Return a matrix with `count` rows, each of which is the vector `a`.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
A column of ones times `a`. Broadcasting does the repeating.
--- numpy
def repeat(a, count):
    return (np.arange(count)[:, None] * 0 + 1) * a
--- torch
def repeat(a, count):
    return (torch.arange(count)[:, None] * 0 + 1) * a
--- tests
[1, 2], 3
[5], 1
n(6), 4
n(3), 20
=== Tensor Puzzle: Find the Bucket | medium | Tensor Puzzle, Array | bucketize(a: array, limits: array) -> ints
`limits` is in ascending order. Return for each number of `a` how many of the limits are at most as large as it.

Solve it in one line, only with arithmetic, comparisons, `@`, `shape`, indexing and `arange`: no other function of the library, and no loop.

After a puzzle in [Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush, MIT license.
--- notes
Compare everything with everything, and add up each row with a product.
--- numpy
def bucketize(a, limits):
    return (a[:, None] >= limits) @ (np.arange(len(limits)) * 0 + 1)
--- torch
def bucketize(a, limits):
    return ((a[:, None] >= limits) * 1) @ (torch.arange(len(limits)) * 0 + 1)
--- tests
[0, 1.5, 9], [1, 2, 3]
[2], [2]
n(20), [-1, -0.5, 0, 0.5, 1]
i(0, 100, 40), [10, 20, 40, 80]
