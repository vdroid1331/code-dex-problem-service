=== Game of Life With Arrays | medium | Array Exercise, Simulation | life(grid: ints, steps: int) -> ints
Each cell of a grid is alive (1) or dead (0) and has up to 8 neighbors. In each step, all at once: a living cell with 2 or 3 living neighbors stays alive, a dead one with exactly 3 comes alive, and all others are dead. Outside of the grid, everything is dead.

Return the grid after `steps` steps, without a loop over cells.
--- notes
Put a border of zeros around the grid, and add up the 8 shifted copies of it. A convolution with ones does the same. Then the rule is a comparison: `(n == 3) | (alive & (n == 2))`.
--- numpy
def life(grid, steps):
    for _ in range(steps):
        z = np.pad(grid, 1)
        n = (z[:-2, :-2] + z[:-2, 1:-1] + z[:-2, 2:] + z[1:-1, :-2] + z[1:-1, 2:] + z[2:, :-2] + z[2:, 1:-1] + z[2:, 2:])
        grid = ((n == 3) | (grid == 1) & (n == 2)).astype(int)
    return grid
--- torch
def life(grid, steps):
    kernel = torch.tensor([[1.0, 1, 1], [1, 0.5, 1], [1, 1, 1]])[None, None]
    grid = grid.double()[None]
    for _ in range(steps):
        n = F.conv2d(grid, kernel, padding=1)  # a living cell counts itself as one half
        grid = ((n > 2) & (n < 4)).double()
    return grid[0].long()
--- tests
[[0, 1, 0], [0, 1, 0], [0, 1, 0]], 1
[[1, 1], [1, 0]], 2
i(0, 2, 12, 15), 5
i(0, 2, 20, 20), 30
=== Distance From Points to Lines | medium | Array Exercise, Geometry | line_distances(points: array, first: array, second: array) -> array
Line `j` goes through `first[j]` and `second[j]`, and never ends. All points are in the plane. Return the matrix with the distance of each point (a row) to each line (a column).
--- notes
The cross product of the line's direction with the way from the line to the point is the area of a parallelogram. Divided by the length of its base, that is the height: the distance.
--- numpy
def line_distances(points, first, second):
    d = second - first
    way = points[:, None] - first
    return np.abs(d[:, 0] * way[..., 1] - d[:, 1] * way[..., 0]) / np.hypot(d[:, 0], d[:, 1])
--- torch
def line_distances(points, first, second):
    d = F.normalize(second - first, dim=1)
    way = points[:, None] - first
    along = (way * d).sum(2, keepdim=True) * d
    return (way - along).norm(dim=2)
--- tests
[[0, 1], [2, 2]], [[0, 0]], [[1, 0]]
[[3, 4]], [[0, 0], [1, 1]], [[0, 5], [2, 2]]
n(8, 2), n(5, 2), n(5, 2)
u(0, 100, 20, 2), u(0, 100, 10, 2), u(0, 100, 10, 2)
=== Closest Value | easy | Array Exercise | closest(a: array, targets: array) -> array
Return for each number in `targets` the number in `a` that is closest to it. No two are equally close.
--- notes
`np.abs(a - targets[:, None]).argmin(axis=1)` compares all pairs. For long arrays, sort `a` and use `searchsorted`: only the two neighbors of the found place can be the closest.
--- numpy
def closest(a, targets):
    return a[np.abs(targets[:, None] - a).argmin(axis=1)]
--- torch
def closest(a, targets):
    a = a.sort().values
    right = torch.searchsorted(a, targets).clamp(1, len(a) - 1)
    low, high = a[right - 1], a[right]
    return torch.where(targets - low < high - targets, low, high)
--- tests
[1, 5, 9], [2, 8]
[3, -1], [0, 0.5, 10]
n(30), (np.array(n(12)) + 0.001).tolist()
u(0, 100, 60), (np.array(u(-10, 110, 30)) + 0.001).tolist()
=== All Combinations of Several Lists | medium | Array Exercise, Combinatorics | combinations(lists: arrays) -> array
Return a matrix with a row for every way to take one number from each list. The first list changes slowest and the last one fastest.
--- notes
`meshgrid` with `indexing="ij"` makes one grid for each list. Stacked along a new last axis and reshaped, they are the rows. This is how all settings of a grid search are listed.
--- numpy
def combinations(lists):
    return np.stack(np.meshgrid(*lists, indexing="ij"), axis=-1).reshape(-1, len(lists))
--- torch
def combinations(lists):
    rows = torch.zeros(1, 0)
    for part in lists:
        rows = torch.hstack([rows.repeat_interleave(len(part), 0), part.repeat(len(rows))[:, None]])
    return rows
--- tests
[[1, 2], [3, 4]]
[[1], [2, 3], [4]]
[n(3), n(4), n(2)]
[[1, 2, 3], [0.1, 0.01], [16, 32, 64, 128], [0, 1]]
=== Checkerboard of Any Size | easy | Array Exercise | checkerboard(height: int, width: int, tile: int) -> ints
Return a `height` × `width` matrix like a checkerboard, whose tiles have `tile` × `tile` cells. The tile in the upper left corner is 0, and tiles beside each other alternate between 0 and 1. Tiles at the right and lower border may be cut off.
--- notes
The tile of a cell is `(r // tile, c // tile)`, and the sum of both decides: even is 0, and odd is 1.
--- numpy
def checkerboard(height, width, tile):
    r, c = np.indices((height, width)) // tile
    return (r + c) % 2
--- torch
def checkerboard(height, width, tile):
    r, c = torch.arange(height) // tile, torch.arange(width) // tile
    return r[:, None] % 2 ^ c % 2
--- tests
2, 4, 1
3, 5, 2
8, 8, 1
10, 13, 3
=== Largest Block | medium | Array Exercise, Prefix Sum | largest_block(a: array, height: int, width: int) -> tuple(int, int, float)
Find the block of `height` × `width` numbers in the matrix `a` with the largest sum. Return the row and column of its upper left corner, and its sum. No two sums are equal.

The time shouldn't depend on the size of the block.
--- notes
With `s[r][c]`, the sum of everything above and to the left, any block is `s[r+h][c+w] − s[r][c+w] − s[r+h][c] + s[r][c]`. With slices, that is one line for all blocks. This table is also called an integral image.
--- numpy
def largest_block(a, height, width):
    s = np.pad(a.cumsum(axis=0).cumsum(axis=1), ((1, 0), (1, 0)))
    sums = s[height:, width:] - s[:-height, width:] - s[height:, :-width] + s[:-height, :-width]
    r, c = np.unravel_index(sums.argmax(), sums.shape)
    return r, c, sums[r, c]
--- torch
def largest_block(a, height, width):
    sums = a.unfold(0, height, 1).unfold(1, width, 1).sum((2, 3))
    best = int(sums.argmax())
    return best // sums.shape[1], best % sums.shape[1], sums.max()
--- tests
[[1, 2, 0], [4, 5, 1]], 1, 2
[[1, -2], [3, 4]], 2, 1
n(10, 12), 3, 4
n(40, 30), 7, 5
=== Rows That Contain Another Row | medium | Array Exercise, Hash Table | shared_rows(a: ints, b: ints) -> ints
Return the positions of all rows of `a` that are also a row of `b`, in ascending order. Both have the same number of columns.
--- notes
Comparing all pairs of rows needs a boolean array with three axes: equal in all columns (`all`), and for any row of `b` (`any`). Instead, `np.unique` over both together with `axis=0` gives each different row a number, and then only numbers have to be compared.
--- numpy
def shared_rows(a, b):
    return np.flatnonzero((a[:, None] == b).all(axis=2).any(axis=1))
--- torch
def shared_rows(a, b):
    _, number = torch.cat([a, b]).unique(dim=0, return_inverse=True)
    return torch.isin(number[:len(a)], number[len(a):]).nonzero().flatten()
--- tests
[[1, 2], [3, 4], [5, 6]], [[5, 6], [1, 2]]
[[1], [2]], [[3]]
i(0, 3, 30, 3), i(0, 3, 8, 3)
i(0, 2, 50, 6), i(0, 2, 20, 6)
=== Solve a Small Linear System for Each Row | medium | Array Exercise, Linear Algebra | batch_solve(a: array, b: array) -> array
`a` has the shape `(count, n, n)`, and `b` has a row for each system. Return the matrix whose row `i` solves `a[i] · x = b[i]`, without a loop over the systems. Every system has exactly one solution.
--- notes
Libraries for arrays work on the last two axes of a stack of matrices. The right side must be a stack of matrices, too: add an axis of length 1, and remove it afterwards. Forgetting it leads to an error, or to a wrong result if the sizes happen to fit.
--- numpy
def batch_solve(a, b):
    return np.linalg.solve(a, b[..., None])[..., 0]
--- torch
def batch_solve(a, b):
    lu, pivots = torch.linalg.lu_factor(a)
    return torch.linalg.lu_solve(lu, pivots, b.unsqueeze(-1)).squeeze(-1)
--- tests
[[[2, 0], [0, 4]]], [[2, 2]]
[[[1, 1], [0, 1]], [[0, 1], [1, 0]]], [[3, 1], [5, 6]]
(np.array(n(6, 3, 3)) + 4 * np.eye(3)).round(2).tolist(), n(6, 3)
(np.array(n(10, 5, 5)) + 6 * np.eye(5)).round(2).tolist(), n(10, 5)
