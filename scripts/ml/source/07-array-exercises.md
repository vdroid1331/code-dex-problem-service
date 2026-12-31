=== Position of the Largest Number | easy | Array Exercise | largest_position(a: array) -> list
`a` can have any number of dimensions. Return the position of its largest number, as a list with an index for each dimension. If it occurs several times, return the first one, row by row.
--- notes
`a.argmax()` counts through all numbers row by row, and `np.unravel_index` turns that into an index for each dimension.
--- numpy
def largest_position(a):
    return np.unravel_index(a.argmax(), a.shape)
--- torch
def largest_position(a):
    return torch.nonzero(a == a.max())[0]
--- tests
[[10, 50, 30], [60, 20, 40]]
[3, 9, 9]
n(3, 4, 5)
[[[1]]]
n(6, 7, 3, 4)
=== Sort Rows by a Column | easy | Array Exercise | sort_by_column(a: array, column: int, descending: bool) -> array
Return the rows of `a` sorted by the numbers in `column`. Rows with the same number keep their order, also if `descending` is true.
--- notes
`argsort` gives the order of the rows, and `kind="stable"` keeps equal ones in place. For the other direction, sort the negative numbers: turning the result around would also turn equal rows around.
--- numpy
def sort_by_column(a, column, descending):
    keys = a[:, column]
    return a[np.argsort(-keys if descending else keys, kind="stable")]
--- torch
def sort_by_column(a, column, descending):
    return a[torch.sort(a[:, column], stable=True, descending=descending).indices]
--- tests
[[9, 2], [4, 5], [7, 0]], 1, false
[[1, 1], [2, 0], [3, 1]], 1, true
[[float(v) for v in i(0, 4, 3)] for _ in range(8)], 2, false
[[5]], 0, true
[[float(v) for v in i(0, 6, 5)] for _ in range(60)], 0, true
=== Moving Average | easy | Array Exercise | moving_average(a: array, size: int) -> array
Return the average of each group of `size` neighbors in `a`, so there are `len(a) - size + 1` numbers. There are up to 20,000 numbers, and `size` can be nearly as large.
--- notes
With cumulative sums that start with a 0, each sum is a difference of two numbers, whatever the size. `np.convolve` with ones is shorter, but does more work for large windows.
--- numpy
def moving_average(a, size):
    sums = np.concatenate([[0], np.cumsum(a)])
    return (sums[size:] - sums[:-size]) / size
--- torch
def moving_average(a, size):
    return a.unfold(0, size, 1).mean(1)
--- tests
[1, 2, 3, 4], 2
[5, 1], 1
n(12), 5
n(6), 6
n(3000), 1200
=== Remove Repeated Neighbors and Zeros | medium | Array Exercise | squeeze_runs(a: ints) -> ints
Where a number in `a` is followed by equal ones, keep only the first. Then remove all zeros. So `[0, 1, 1, 2, 0, 2]` becomes `[1, 2, 2]`: a zero in between separates equal numbers. Do it without a loop.
--- notes
Compare the array with itself moved by one: `a[1:] != a[:-1]` marks every start of a run except the first one, which always counts. Combine it with `a != 0`.
--- numpy
def squeeze_runs(a):
    first = np.concatenate([[True], a[1:] != a[:-1]])
    return a[first & (a != 0)]
--- torch
def squeeze_runs(a):
    values = torch.unique_consecutive(a)
    return values[values != 0]
--- tests
[0, 0, 1, 1, 1, 2, 2, 0, 1, 3, 3, 3]
[0, 1, 1, 2, 0, 2]
i(0, 3, 30)
[0]
i(0, 2, 300)
=== Numbers as Bits | easy | Array Exercise | to_bits(a: ints, m: int) -> ints
Write each number of `a`, from 0 to `2^m − 1`, as a row with its `m` bits, the most significant one first.
--- notes
Put the numbers in a column and shift them by a row of `m − 1` down to 0. The last bit of each result is the answer. This is broadcasting: a column and a row make a table.
--- numpy
def to_bits(a, m):
    return a[:, None] >> np.arange(m)[::-1] & 1
--- torch
def to_bits(a, m):
    powers = 2 ** torch.arange(m - 1, -1, -1)
    return (a.unsqueeze(1).bitwise_and(powers) > 0).long()
--- tests
[1, 2, 5], 4
[0, 1], 1
i(0, 256, 8), 8
[1023], 10
i(0, 65536, 60), 16
=== Cut Out the Object | medium | Array Exercise | crop(image: ints) -> ints
In `image`, all numbers that aren't 0 belong to an object. Return the smallest rectangle of the image that contains all of them, zeros inside of it included. If there is no object, return an empty array.
--- notes
`(image != 0).any(axis=1)` says which rows have something. The first and the last of them, and the same for the columns, are the edges.
--- numpy
def crop(image):
    rows, columns = np.nonzero(image)
    if len(rows) == 0:
        return np.array([], dtype=int)
    return image[rows.min():rows.max() + 1, columns.min():columns.max() + 1]
--- torch
def crop(image):
    if not image.any():
        return torch.tensor([])
    rows, columns = (torch.where((image != 0).any(dim=d))[0] for d in (1, 0))
    return image[rows[0]:rows[-1] + 1, columns[0]:columns[-1] + 1]
--- tests
[[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 2, 0], [0, 0, 0, 0]]
[[0, 0], [0, 0]]
[[0, 0, 0], [0, 7, 0]]
[[3]]
[[int(r > 5 and c > 3 and v > 0) * v for c, v in enumerate(row)] for r, row in enumerate(i(0, 3, 20, 15))]
=== Sum Up by Group | easy | Array Exercise | sum_by_group(values: array, groups: ints, size: int) -> array
Number `i` of `values` belongs to group `groups[i]`. Return the sum of each of the `size` groups, 0 for those without values.
--- notes
`result[groups] += values` is wrong: of several values for the same group, only the last one is added. `np.bincount` with weights, or `np.add.at`, adds up all of them.
--- numpy
def sum_by_group(values, groups, size):
    return np.bincount(groups, weights=values, minlength=size)
--- torch
def sum_by_group(values, groups, size):
    return torch.zeros(size).index_add(0, groups, values)
--- tests
[1, 2, 3, 4], [0, 1, 0, 1], 2
[5], [2], 4
n(20), i(0, 6, 20), 6
[1.5, 2.5], [0, 0], 1
n(300), i(0, 40, 300), 45
=== Pad With Zeros When Slicing | medium | Array Exercise | padded_slice(a: array, top: int, left: int, height: int, width: int) -> array
Return the part of the matrix `a` with `height` rows and `width` columns that begins at row `top` and column `left`. It can lie partly or completely outside of `a`, also with negative positions. Fill what is outside with 0.
--- notes
Start with zeros and copy what both have in common. A negative start in a slice counts from the end in NumPy, which gives a wrong result without an error, so clip all four edges first.
--- numpy
def padded_slice(a, top, left, height, width):
    result = np.zeros((height, width))
    r0, r1 = np.clip([top, top + height], 0, a.shape[0])
    c0, c1 = np.clip([left, left + width], 0, a.shape[1])
    result[r0 - top:r1 - top, c0 - left:c1 - left] = a[r0:r1, c0:c1] if r1 > r0 and c1 > c0 else 0
    return result
--- torch
def padded_slice(a, top, left, height, width):
    rows, columns = torch.arange(top, top + height), torch.arange(left, left + width)
    inside = ((rows >= 0) & (rows < a.shape[0]))[:, None] & ((columns >= 0) & (columns < a.shape[1]))
    return a[rows.clamp(0, a.shape[0] - 1)][:, columns.clamp(0, a.shape[1] - 1)] * inside
--- tests
[[1, 2], [3, 4]], 1, 1, 2, 2
[[1, 2], [3, 4]], -1, 0, 2, 3
n(5, 6), 2, 1, 3, 4
[[1, 2], [3, 4]], 7, -9, 2, 2
n(10, 10), -3, 6, 16, 12
=== Block Diagonal Matrix | medium | Array Exercise, Linear Algebra | block_diagonal(blocks: array) -> array
`blocks` has shape `(n, a, b)`. Return a matrix of shape `(n · a, n · b)` with the blocks along its diagonal and 0 everywhere else.
--- notes
Make an array of the shape `(n, a, n, b)`, set `result[i, :, i, :]` for all `i` at once with index arrays, and reshape it. The reshape works because the rows of a block lie next to each other in the first two dimensions.
--- numpy
def block_diagonal(blocks):
    n, a, b = blocks.shape
    result = np.zeros((n, a, n, b))
    result[np.arange(n), :, np.arange(n)] = blocks
    return result.reshape(n * a, n * b)
--- torch
def block_diagonal(blocks):
    return torch.block_diag(*blocks)
--- tests
[[[1, 2], [3, 4]], [[5, 6], [7, 8]]]
[[[1, 2]], [[3, 4]]]
n(3, 2, 4)
n(1, 2, 2)
n(6, 3, 3)
=== Local Extremes of a Sequence | medium | Array Exercise | local_minima(a: array, n: int) -> list
Return the positions of all numbers in `a` that are less than or equal to each of the `n` numbers before and after them. At the edges, only compare with those that are there.
--- notes
Put `n` times infinity at both ends, then take the minimum of each window of `2n + 1` numbers. A position counts if its number is that minimum.
--- numpy
def local_minima(a, n):
    padded = np.pad(a, n, constant_values=np.inf)
    lowest = np.lib.stride_tricks.sliding_window_view(padded, 2 * n + 1).min(1)
    return np.flatnonzero(a == lowest).tolist()
--- torch
def local_minima(a, n):
    lowest = -F.max_pool1d(-a[None, None], 2 * n + 1, stride=1, padding=n)[0, 0]
    return torch.nonzero(a == lowest)[:, 0]
--- tests
[3, 1, 2, 0, 5], 1
[3, 1, 2, 0, 5], 2
n(25), 2
[4, 4, 4], 1
n(300), 6
=== Padding Masks From Lengths | easy | Array Exercise, Natural Language Processing | padding_mask(lengths: ints, left: bool) -> ints
A batch of texts has the given `lengths`. Return a matrix with a row for each text and as many columns as the longest one has tokens. It has a 1 where the text has a token and 0 for the padding, which is on the left side if `left` is true, otherwise on the right.
--- notes
Compare a row with the positions to a column with the lengths. For padding on the left, a token is there from `longest − length` on. Models that write text need it on the left, so that all texts end at the same place.
--- numpy
def padding_mask(lengths, left):
    longest = lengths.max()
    position = np.arange(longest)
    lengths = lengths[:, None]
    return (position >= longest - lengths if left else position < lengths).astype(int)
--- torch
def padding_mask(lengths, left):
    parts = [torch.ones(length, dtype=torch.long) for length in lengths]
    return nn.utils.rnn.pad_sequence(parts, batch_first=True, padding_side="left" if left else "right")
--- tests
[3, 5, 4], false
[3, 5, 4], true
i(1, 9, 6), false
[1], true
i(1, 40, 30), true
=== Pick One Number From Each Row | easy | Array Exercise | gather_rows(a: array, index: ints) -> array
Return `a[i][index[i]]` for each row `i`. This is what is needed to get the probability of the right class for each sample.
--- notes
`a[index]` would pick whole rows. With an array for the rows and one for the columns, NumPy takes them in pairs. `take_along_axis` and PyTorch's `gather` do the same if the index has two dimensions.
--- numpy
def gather_rows(a, index):
    return a[np.arange(len(a)), index]
--- torch
def gather_rows(a, index):
    return a.gather(1, index.unsqueeze(1)).squeeze(1)
--- tests
[[0.1, 0.9], [0.8, 0.2]], [1, 1]
[[7]], [0]
n(6, 4), i(0, 4, 6)
n(3, 2), [0, 1, 0]
n(80, 10), i(0, 10, 80)
=== Pairs of Distances | medium | Array Exercise, Math | cosine_distances(a: array, b: array) -> array
Return a matrix with the cosine distance of each row of `a` and each row of `b`: 1 minus the cosine of the angle between them. If a row has only zeros, its distance to everything is 1.
--- notes
Divide the rows by their lengths, and replace a length of 0 by 1. Then one matrix product gives all cosines. Doing it in this order avoids an array with all pairs of rows.
--- numpy
def cosine_distances(a, b):
    def unit(x):
        length = np.linalg.norm(x, axis=1, keepdims=True)
        return x / np.where(length == 0, 1, length)
    return 1 - unit(a) @ unit(b).T
--- torch
def cosine_distances(a, b):
    return 1 - F.cosine_similarity(a[:, None], b[None], dim=-1)
--- tests
[[1, 0], [1, 1]], [[0, 2], [3, 3]]
[[0, 0], [1, 2]], [[1, 0]]
n(4, 3), n(5, 3)
[[2, 1]], [[-2, -1]]
n(25, 8), n(20, 8)
=== Fill Gaps With the Last Value | medium | Array Exercise | forward_fill(a: array, missing: bools) -> array
Both inputs have the same shape, `(rows, columns)`. Replace each number of `a` that is `missing` by the last one before it in the same row that isn't. If there is none, use 0. Do it without a loop over the columns.
--- notes
Write the own column where a number is there, and -1 where not. The cumulative maximum along the row then says where to copy from.
--- numpy
def forward_fill(a, missing):
    source = np.maximum.accumulate(np.where(missing, -1, np.arange(a.shape[1])), axis=1)
    return np.where(source >= 0, np.take_along_axis(a, np.maximum(source, 0), axis=1), 0.0)
--- torch
def forward_fill(a, missing):
    source = torch.arange(1, a.shape[1] + 1).expand_as(a).masked_fill(missing, 0).cummax(1).values
    return F.pad(a, (1, 0)).gather(1, source)
--- tests
[[1, 2, 3, 4]], [[false, true, true, false]]
[[1, 2], [3, 4]], [[true, false], [true, true]]
n(4, 6), b(4, 6)
[[5]], [[false]]
n(20, 25), b(20, 25)
=== Rank the Scores | easy | Array Exercise | ranks(a: array) -> ints
Return the rank of each number in `a`: 1 for the largest, 2 for the next one and so on. Equal numbers get the same rank, and the next rank is not left out: `[5, 9, 9, 1]` gives `[2, 1, 1, 3]`.
--- notes
`np.unique` sorts the different numbers, and with `return_inverse` also says which of them each entry is. For negative numbers of `a`, that is the rank counted from 0.
--- numpy
def ranks(a):
    return np.unique(-a, return_inverse=True)[1] + 1
--- torch
def ranks(a):
    different = a.unique()
    return (different[None] > a[:, None]).sum(1) + 1
--- tests
[5, 9, 9, 1]
[0.5]
[float(v) for v in i(0, 6, 15)]
[1, 2, 3]
[float(v) for v in i(0, 40, 200)]
=== Contingency Table | easy | Array Exercise, Statistics | contingency_table(a: ints, b: ints) -> ints
Two people sorted the same things into groups. `a[i]` and `b[i]` say where they put thing `i`. Return a table with a row for each group of `a` and a column for each group of `b`, both in ascending order of the group numbers that really occur. Each entry counts how many things are in both.
--- notes
`np.unique(…, return_inverse=True)` numbers the groups without gaps. Then `row · columns + column` is a single number for each pair, and `bincount` counts them.
--- numpy
def contingency_table(a, b):
    rows, r = np.unique(a, return_inverse=True)
    columns, c = np.unique(b, return_inverse=True)
    return np.bincount(r * len(columns) + c, minlength=len(rows) * len(columns)).reshape(len(rows), -1)
--- torch
def contingency_table(a, b):
    left = (a[:, None] == a.unique()).long()
    right = (b[:, None] == b.unique()).long()
    return left.T @ right
--- tests
[0, 0, 1, 1], [0, 1, 1, 1]
[7, 3, 7], [9, 9, 9]
i(0, 4, 20), i(5, 8, 20)
[-1], [2]
i(0, 30, 200), i(0, 9, 200)
=== Upsample by Repeating | easy | Array Exercise, Computer Vision | upsample(image: array, factor: int) -> array
Make an image larger by turning each pixel into a square of `factor × factor` equal ones. `image` has shape `(channels, height, width)`.
--- notes
Repeat along the rows, then along the columns. `np.repeat` repeats each entry, while `np.tile` repeats the whole image next to itself.
--- numpy
def upsample(image, factor):
    return image.repeat(factor, axis=1).repeat(factor, axis=2)
--- torch
def upsample(image, factor):
    return F.interpolate(image[None], scale_factor=factor, mode="nearest")[0]
--- tests
[[[1, 2], [3, 4]]], 2
[[[5]], [[6]]], 3
n(3, 2, 3), 2
n(1, 3, 2), 1
n(3, 6, 5), 4
=== Lower Triangle as a Matrix | medium | Array Exercise, Linear Algebra | symmetric(values: array) -> array
Of a symmetric matrix, only the numbers on and below the diagonal are stored, row by row: `[1, 2, 3, 4, 5, 6]` stands for the rows `[1]`, `[2, 3]` and `[4, 5, 6]`. Return the whole matrix.
--- notes
With `n (n + 1) / 2` numbers, solve for `n`. `np.tril_indices` gives the positions in exactly this order, and writing to `(row, column)` and `(column, row)` fills both halves without counting the diagonal twice.
--- numpy
def symmetric(values):
    n = int((np.sqrt(8 * len(values) + 1) - 1) / 2 + 0.5)
    row, column = np.tril_indices(n)
    result = np.empty((n, n))
    result[row, column] = result[column, row] = values
    return result
--- torch
def symmetric(values):
    n = next(n for n in itertools.count() if n * (n + 1) // 2 == len(values))
    lower = torch.zeros(n, n)
    lower[torch.ones(n, n).tril().bool()] = values
    return lower + lower.tril(-1).T
--- tests
[1, 2, 3, 4, 5, 6]
[7]
n(10)
n(3)
n(210)
=== Sample Without Replacement | medium | Array Exercise, Probability | weighted_order(weights: array, random: array) -> list
Draw all things one after the other without putting them back, where thing `i` is drawn with a probability in proportion to `weights[i]`. There is a trick for doing this at once: compute

```math
k_i = \frac{\ln(\text{random}_i)}{\text{weight}_i}
```

with a random number between 0 and 1 for each thing, and sort them by it, the largest first. Return that order. No two are equal.
--- paper
[Weighted random sampling with a reservoir](https://doi.org/10.1016/j.ipl.2005.11.003) (2006)
--- notes
`−ln(random) / weight` is an exponentially distributed waiting time with the rate `weight`. The thing with the shortest time comes first, and its chance to win is its share of all rates. The rest then races on in the same way. The first `k` are a sample of size `k`.
--- numpy
def weighted_order(weights, random):
    return np.argsort(-np.log(random) / weights).tolist()
--- torch
def weighted_order(weights, random):
    return (random.log() / weights).sort(descending=True).indices
--- tests
[1, 10], [0.5, 0.4]
[1, 1, 1], [0.2, 0.9, 0.5]
u(0.5, 5, 12), u(0.01, 0.99, 12)
[3], [0.5]
[v + 0.5 for v in perm(80)], [(v + 1) / 82 for v in perm(80)]
=== Unfold a Batch of Images | medium | Array Exercise, Computer Vision | image_grid(images: array, columns: int, gap: int) -> array
Show many images in one. `images` has shape `(n, height, width)`. Put them into a grid with `columns` columns, row by row, with `gap` rows and columns of zeros between neighbors, but not around the grid. Fill places that are left over in the last row with 0. If there are fewer images than columns, the grid still has all columns.
--- notes
Add missing images of zeros, and the gap to the right of and below each image. Then reshape to `(rows, columns, h, w)`, swap the two middle dimensions, and reshape to one image. At the end, cut off the last gap.
--- numpy
def image_grid(images, columns, gap):
    n, h, w = images.shape
    rows = -(-n // columns)
    cells = np.pad(images, ((0, rows * columns - n), (0, gap), (0, gap)))
    grid = cells.reshape(rows, columns, h + gap, w + gap).swapaxes(1, 2).reshape(rows * (h + gap), -1)
    return grid[:rows * (h + gap) - gap, :columns * (w + gap) - gap]
--- torch
def image_grid(images, columns, gap):
    n, h, w = images.shape
    rows = math.ceil(n / columns)
    grid = torch.zeros(rows * h + (rows - 1) * gap, columns * w + (columns - 1) * gap)
    for i, image in enumerate(images):
        top, left = i // columns * (h + gap), i % columns * (w + gap)
        grid[top:top + h, left:left + w] = image
    return grid
--- tests
[[[1, 1]], [[2, 2]], [[3, 3]]], 2, 1
[[[1]], [[2]]], 2, 0
n(5, 2, 3), 3, 2
n(1, 2, 2), 3, 1
n(14, 5, 4), 5, 1
