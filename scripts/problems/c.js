// The solutions of the sample problems in C. A header is generated for each, so only what comes
// before and inside of the function is here.
module.exports = {
    'maximum-subarray': { body: `
int best = nums[0], current = 0;
for (int i = 0; i < numsSize; i++) {
    current = current > 0 ? current + nums[i] : nums[i];
    if (current > best) best = current;
}
return best;` },
    'pair-with-target-sum': {
        before: `
struct Item { long long value; int index; };

static int byValue(const void* a, const void* b) {
    const struct Item *x = a, *y = b;
    if (x->value != y->value) return x->value < y->value ? -1 : 1;
    return x->index - y->index;
}`,
        body: `
struct Item* items = malloc(numsSize * sizeof(struct Item));
for (int i = 0; i < numsSize; i++) items[i] = (struct Item){nums[i], i};
qsort(items, numsSize, sizeof(struct Item), byValue);
int left = 0, right = numsSize - 1;
while (left < right && items[left].value + items[right].value != target) {
    if (items[left].value + items[right].value < target) left++;
    else right--;
}
int a = items[left].index, b = items[right].index;
int* pair = malloc(2 * sizeof(int));
pair[0] = a < b ? a : b;
pair[1] = a < b ? b : a;
*returnSize = 2;
return pair;`
    },
    'balanced-brackets': { body: `
char* open = malloc(strlen(s) + 1);
int count = 0;
for (; *s; s++) {
    if (*s == '(') open[count++] = ')';
    else if (*s == '[') open[count++] = ']';
    else if (*s == '{') open[count++] = '}';
    else if (count == 0 || open[--count] != *s) return false;
}
return count == 0;` },
    'turn-a-linked-list-around': { body: `
struct ListNode* previous = NULL;
while (head) {
    struct ListNode* next = head->next;
    head->next = previous;
    previous = head;
    head = next;
}
return previous;` },
    'ways-up-the-stairs': { body: `
int previous = 1, ways = 1;
for (int i = 2; i <= n; i++) {
    int next = previous + ways;
    previous = ways;
    ways = next;
}
return ways;` },
    'longest-stretch-without-repeats': { body: `
int next[256] = {0}, start = 0, best = 0;
for (int i = 0; s[i]; i++) {
    unsigned char c = s[i];
    if (next[c] > start) start = next[c];
    next[c] = i + 1;
    if (i - start + 1 > best) best = i - start + 1;
}
return best;` },
    'combine-booked-times': {
        before: `
static int byStart(const void* a, const void* b) {
    return (*(int* const*)a)[0] - (*(int* const*)b)[0];
}`,
        body: `
qsort(bookings, bookingsSize, sizeof(int*), byStart);
int count = 0;
for (int i = 0; i < bookingsSize; i++) {
    if (count > 0 && bookings[i][0] <= bookings[count - 1][1]) {
        if (bookings[i][1] > bookings[count - 1][1]) bookings[count - 1][1] = bookings[i][1];
    } else {
        bookings[count++] = bookings[i];
    }
}
*returnSize = count;
*returnColumnSizes = malloc(count * sizeof(int));
for (int i = 0; i < count; i++) (*returnColumnSizes)[i] = 2;
return bookings;`
    },
    'tree-floor-by-floor': {
        before: `
static int countNodes(struct TreeNode* node) {
    return node ? 1 + countNodes(node->left) + countNodes(node->right) : 0;
}`,
        body: `
int total = countNodes(root), waiting = 0, done = 0;
int** result = malloc((total + 1) * sizeof(int*));
*returnColumnSizes = malloc((total + 1) * sizeof(int));
*returnSize = 0;
struct TreeNode** nodes = malloc((total + 1) * sizeof(struct TreeNode*));
if (root) nodes[waiting++] = root;
while (done < waiting) {
    int size = waiting - done;
    int* floor = malloc(size * sizeof(int));
    for (int i = 0; i < size; i++) {
        struct TreeNode* node = nodes[done++];
        floor[i] = node->val;
        if (node->left) nodes[waiting++] = node->left;
        if (node->right) nodes[waiting++] = node->right;
    }
    (*returnColumnSizes)[*returnSize] = size;
    result[(*returnSize)++] = floor;
}
return result;`
    },
    'count-the-islands': { body: `
int rows = gridSize, columns = gridColSize[0], islands = 0;
int* waiting = malloc(rows * columns * sizeof(int));
for (int start = 0; start < rows * columns; start++) {
    if (grid[start / columns][start % columns] != '1') continue;
    islands++;
    int count = 0;
    waiting[count++] = start;
    grid[start / columns][start % columns] = '0';
    while (count > 0) {
        int place = waiting[--count];
        int steps[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int i = 0; i < 4; i++) {
            int row = place / columns + steps[i][0], column = place % columns + steps[i][1];
            if (row < 0 || row >= rows || column < 0 || column >= columns || grid[row][column] != '1') continue;
            grid[row][column] = '0';
            waiting[count++] = row * columns + column;
        }
    }
}
return islands;` },
    'fewest-edits-between-words': { body: `
int width = strlen(wanted);
int* row = malloc((width + 1) * sizeof(int));
for (int j = 0; j <= width; j++) row[j] = j;
for (int i = 1; source[i - 1]; i++) {
    int diagonal = row[0];
    row[0] = i;
    for (int j = 1; j <= width; j++) {
        int above = row[j], fewest = diagonal;
        if (source[i - 1] != wanted[j - 1]) {
            if (above < fewest) fewest = above;
            if (row[j - 1] < fewest) fewest = row[j - 1];
            fewest++;
        }
        row[j] = fewest;
        diagonal = above;
    }
}
return row[width];` },
    'average-of-every-window': { body: `
double* averages = malloc((numsSize + 1) * sizeof(double));
long long sum = 0;
*returnSize = 0;
for (int i = 0; i < numsSize; i++) {
    sum += nums[i];
    if (i >= k) sum -= nums[i - k];
    if (i >= k - 1) averages[(*returnSize)++] = (double)sum / k;
}
return averages;` },
    'numbers-in-both-lists': {
        before: `
static int compare(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}`,
        body: `
qsort(first, firstSize, sizeof(int), compare);
qsort(second, secondSize, sizeof(int), compare);
int* both = malloc((firstSize + 1) * sizeof(int));
int count = 0;
for (int i = 0, j = 0; i < firstSize && j < secondSize;) {
    if (first[i] < second[j]) i++;
    else if (first[i] > second[j]) j++;
    else {
        if (count == 0 || both[count - 1] != first[i]) both[count++] = first[i];
        i++;
        j++;
    }
}
*returnSize = count;
return both;`
    },
    'rearrange-without-twins': { body: `
int length = strlen(s), counts[256] = {0}, most = 0;
for (int i = 0; i < length; i++) counts[(unsigned char)s[i]]++;
for (int c = 0; c < 256; c++) if (counts[c] > counts[most]) most = c;
if (counts[most] > (length + 1) / 2) return "";
// The most common letter takes the even places first, then all others follow
char* result = calloc(length + 1, 1);
int place = 0;
for (int i = -1; i < 256; i++) {
    int c = i < 0 ? most : i;
    for (; counts[c] > 0; counts[c]--) {
        result[place] = c;
        place += 2;
        if (place >= length) place = 1;
    }
}
return result;` }
};
