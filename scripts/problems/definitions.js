const cpp = (signature) => `class Solution {\npublic:\n    ${signature} {\n        \n    }\n};`;
const java = (signature) => `class Solution {\n    public ${signature} {\n        \n    }\n}`;
const python = (signature) => `class Solution:\n    def ${signature}:`;

const range = (length, value) => Array.from({ length }, (_, i) => value(i));

module.exports = [
    {
        title: 'Pair With Target Sum',
        tags: ['Array', 'Hash Table'],
        difficulty: 'easy',
        description: `
You get a list of integers \`nums\` and an integer \`target\`. Exactly one pair of numbers in the list adds up to \`target\`.

Return the positions of the two numbers, counted from 0, with the smaller position first. A number can't be paired with itself.

### Example 1

- Input: \`nums = [4, 9, 1, 6], target = 7\`
- Output: \`[2, 3]\`
- \`nums[2] + nums[3]\` is \`1 + 6 = 7\`.

### Example 2

- Input: \`nums = [5, 5], target = 10\`
- Output: \`[0, 1]\`

### Constraints

- The list has between 2 and 50,000 numbers.
- Each number, and \`target\`, is between -1,000,000,000 and 1,000,000,000.
`,
        editorial: 'Go through the list once and remember the position of every number so far. For each number, look up whether `target` minus that number has already been seen.',
        stubs: {
            CPP: cpp('vector<int> pairWithSum(vector<int>& nums, int target)'),
            JAVA: java('int[] pairWithSum(int[] nums, int target)'),
            PYTHON: python('pairWithSum(self, nums: List[int], target: int) -> List[int]')
        },
        tests: [
            [[[4, 9, 1, 6], 7], [2, 3]],
            [[[5, 5], 10], [0, 1]],
            [[[-3, 8, 12, -7], -10], [0, 3]],
            [[[0, 4, 3, 0], 0], [0, 3]],
            [[[3, 2, 4], 6], [1, 2]],
            [[[1000000000, 1, -1000000000, 5], 0], [0, 2]],
            [[range(50000, i => i * 2 + (i === 49999 ? 1 : 0)), 199995], [49998, 49999]]
        ],
        solutions: {
            CPP: `class Solution {
public:
    vector<int> pairWithSum(vector<int>& nums, int target) {
        unordered_map<long long, int> seen;
        for (int i = 0; i < (int) nums.size(); i++) {
            auto it = seen.find((long long) target - nums[i]);
            if (it != seen.end()) return {it->second, i};
            seen[nums[i]] = i;
        }
        return {};
    }
};`,
            JAVA: `class Solution {
    public int[] pairWithSum(int[] nums, int target) {
        Map<Long, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer other = seen.get((long) target - nums[i]);
            if (other != null) return new int[]{other, i};
            seen.put((long) nums[i], i);
        }
        return new int[0];
    }
}`,
            PYTHON: `class Solution:
    def pairWithSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`
        }
    },
    {
        title: 'Balanced Brackets',
        tags: ['Stack', 'String'],
        difficulty: 'easy',
        description: `
A text \`s\` consists only of the brackets \`(\`, \`)\`, \`[\`, \`]\`, \`{\` and \`}\`. Decide whether it is balanced.

It is balanced if every opening bracket is closed by one of the same kind, and brackets are closed in the reverse order in which they were opened.

### Example 1

- Input: \`s = "{[]()}"\`
- Output: \`true\`

### Example 2

- Input: \`s = "([)]"\`
- Output: \`false\`
- The round bracket is closed while the square one is still open.

### Constraints

- \`s\` has between 1 and 50,000 characters.
`,
        editorial: 'Put every opening bracket on a stack. A closing bracket has to match the one on top, which is then removed. At the end the stack has to be empty.',
        stubs: {
            CPP: cpp('bool isBalanced(string s)'),
            JAVA: java('boolean isBalanced(String s)'),
            PYTHON: python('isBalanced(self, s: str) -> bool')
        },
        tests: [
            [['{[]()}'], true],
            [['([)]'], false],
            [['('], false],
            [[']'], false],
            [['()[]{}'], true],
            [['(()'], false],
            [['())'], false],
            [['('.repeat(25000) + ')'.repeat(25000)], true],
            [['['.repeat(25000) + ']'.repeat(24999) + '}'], false]
        ],
        solutions: {
            CPP: `class Solution {
public:
    bool isBalanced(string s) {
        string open;
        for (char c : s) {
            if (c == '(') open += ')';
            else if (c == '[') open += ']';
            else if (c == '{') open += '}';
            else if (open.empty() || open.back() != c) return false;
            else open.pop_back();
        }
        return open.empty();
    }
};`,
            JAVA: `class Solution {
    public boolean isBalanced(String s) {
        Deque<Character> open = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') open.push(')');
            else if (c == '[') open.push(']');
            else if (c == '{') open.push('}');
            else if (open.isEmpty() || open.pop() != c) return false;
        }
        return open.isEmpty();
    }
}`,
            PYTHON: `class Solution:
    def isBalanced(self, s: str) -> bool:
        pairs = {"(": ")", "[": "]", "{": "}"}
        open = []
        for c in s:
            if c in pairs:
                open.append(pairs[c])
            elif not open or open.pop() != c:
                return False
        return not open`
        }
    },
    {
        title: 'Turn a Linked List Around',
        tags: ['Linked List'],
        difficulty: 'easy',
        description: `
You get the first node, \`head\`, of a singly linked list. Reverse the order of its nodes and return the new first node.

### Example 1

- Input: \`head = [3, 1, 4]\`
- Output: \`[4, 1, 3]\`

### Example 2

- Input: \`head = []\`
- Output: \`[]\`

### Constraints

- The list has between 0 and 5,000 nodes.
- Each value is between -10,000 and 10,000.
`,
        editorial: 'Walk along the list and point each node to the one before it. Keep the next node in a variable first, or the rest of the list is lost.',
        stubs: {
            CPP: cpp('ListNode* reverse(ListNode* head)'),
            JAVA: java('ListNode reverse(ListNode head)'),
            PYTHON: python('reverse(self, head: Optional[ListNode]) -> Optional[ListNode]')
        },
        tests: [
            [[[3, 1, 4]], [4, 1, 3]],
            [[[]], []],
            [[[7]], [7]],
            [[[1, 2]], [2, 1]],
            [[[-5, -5, 0, 10000, -10000]], [-10000, 10000, 0, -5, -5]],
            [[range(5000, i => i)], range(5000, i => 4999 - i)]
        ],
        solutions: {
            CPP: `class Solution {
public:
    ListNode* reverse(ListNode* head) {
        ListNode* previous = nullptr;
        while (head) {
            ListNode* next = head->next;
            head->next = previous;
            previous = head;
            head = next;
        }
        return previous;
    }
};`,
            JAVA: `class Solution {
    public ListNode reverse(ListNode head) {
        ListNode previous = null;
        while (head != null) {
            ListNode next = head.next;
            head.next = previous;
            previous = head;
            head = next;
        }
        return previous;
    }
}`,
            PYTHON: `class Solution:
    def reverse(self, head: Optional[ListNode]) -> Optional[ListNode]:
        previous = None
        while head:
            head.next, previous, head = previous, head, head.next
        return previous`
        }
    },
    {
        title: 'Ways Up the Stairs',
        tags: ['Dynamic Programming', 'Math'],
        difficulty: 'easy',
        description: `
A staircase has \`n\` steps. With every move you go up either 1 or 2 steps.

In how many different ways can you get exactly to the top?

### Example 1

- Input: \`n = 3\`
- Output: \`3\`
- The ways are 1 + 1 + 1, 1 + 2 and 2 + 1.

### Example 2

- Input: \`n = 1\`
- Output: \`1\`

### Constraints

- \`n\` is between 1 and 45.
`,
        editorial: 'The last move came from one or two steps below. So the number of ways to a step is the sum of the ways to the two steps before it. Only those two numbers have to be kept.',
        stubs: {
            CPP: cpp('int countWays(int n)'),
            JAVA: java('int countWays(int n)'),
            PYTHON: python('countWays(self, n: int) -> int')
        },
        tests: [[[3], 3], [[1], 1], [[2], 2], [[4], 5], [[10], 89], [[45], 1836311903]],
        solutions: {
            CPP: `class Solution {
public:
    int countWays(int n) {
        int previous = 1, ways = 1;
        for (int i = 2; i <= n; i++) {
            int next = previous + ways;
            previous = ways;
            ways = next;
        }
        return ways;
    }
};`,
            JAVA: `class Solution {
    public int countWays(int n) {
        int previous = 1, ways = 1;
        for (int i = 2; i <= n; i++) {
            int next = previous + ways;
            previous = ways;
            ways = next;
        }
        return ways;
    }
}`,
            PYTHON: `class Solution:
    def countWays(self, n: int) -> int:
        previous, ways = 1, 1
        for _ in range(n - 1):
            previous, ways = ways, previous + ways
        return ways`
        }
    },
    {
        title: 'Longest Stretch Without Repeats',
        tags: ['Hash Table', 'Sliding Window', 'String'],
        difficulty: 'medium',
        description: `
Find the longest part of the text \`s\` in which no character appears twice, and return its length. The part has to be connected.

### Example 1

- Input: \`s = "banana"\`
- Output: \`3\`
- The longest such part is \`"ban"\`.

### Example 2

- Input: \`s = "zzz"\`
- Output: \`1\`

### Constraints

- \`s\` has between 1 and 50,000 characters: letters, digits and symbols, but no spaces.
`,
        editorial: 'Move a window over the text. When its new last character is already inside, move the start to just after the earlier copy. Remembering the last position of each character makes that a single step.',
        stubs: {
            CPP: cpp('int longestStretch(string s)'),
            JAVA: java('int longestStretch(String s)'),
            PYTHON: python('longestStretch(self, s: str) -> int')
        },
        tests: [
            [['banana'], 3],
            [['zzz'], 1],
            [['a'], 1],
            [['abba'], 2],
            [['dvdf'], 3],
            [['aB1!aB2?'], 6],
            [['abcdefghij'.repeat(5000)], 10],
            [['x'.repeat(49999) + 'y'], 2]
        ],
        solutions: {
            CPP: `class Solution {
public:
    int longestStretch(string s) {
        vector<int> last(128, -1);
        int start = 0, best = 0;
        for (int i = 0; i < (int) s.size(); i++) {
            start = max(start, last[s[i]] + 1);
            last[s[i]] = i;
            best = max(best, i - start + 1);
        }
        return best;
    }
};`,
            JAVA: `class Solution {
    public int longestStretch(String s) {
        int[] last = new int[128];
        Arrays.fill(last, -1);
        int start = 0, best = 0;
        for (int i = 0; i < s.length(); i++) {
            start = Math.max(start, last[s.charAt(i)] + 1);
            last[s.charAt(i)] = i;
            best = Math.max(best, i - start + 1);
        }
        return best;
    }
}`,
            PYTHON: `class Solution:
    def longestStretch(self, s: str) -> int:
        last = {}
        start = best = 0
        for i, c in enumerate(s):
            start = max(start, last.get(c, -1) + 1)
            last[c] = i
            best = max(best, i - start + 1)
        return best`
        }
    },
    {
        title: 'Combine Booked Times',
        tags: ['Array', 'Sorting'],
        difficulty: 'medium',
        description: `
A room has a list of \`bookings\`. Each one is a pair \`[start, end]\`, and they are in no particular order.

Combine bookings that overlap or touch, and return the times when the room is taken, sorted by start.

### Example 1

- Input: \`bookings = [[6, 8], [1, 3], [2, 5]]\`
- Output: \`[[1, 5], [6, 8]]\`
- \`[1, 3]\` and \`[2, 5]\` overlap.

### Example 2

- Input: \`bookings = [[1, 4], [4, 9]]\`
- Output: \`[[1, 9]]\`

### Constraints

- There are between 1 and 10,000 bookings.
- \`0 <= start <= end <= 1,000,000\`
`,
        editorial: 'Sort the bookings by start. Each one then either begins before the last combined time ends, and can only extend it, or starts a new one.',
        stubs: {
            CPP: cpp('vector<vector<int>> combine(vector<vector<int>>& bookings)'),
            JAVA: java('int[][] combine(int[][] bookings)'),
            PYTHON: python('combine(self, bookings: List[List[int]]) -> List[List[int]]')
        },
        tests: [
            [[[[6, 8], [1, 3], [2, 5]]], [[1, 5], [6, 8]]],
            [[[[1, 4], [4, 9]]], [[1, 9]]],
            [[[[5, 5]]], [[5, 5]]],
            [[[[1, 10], [2, 3], [4, 5]]], [[1, 10]]],
            [[[[3, 4], [1, 2]]], [[1, 2], [3, 4]]],
            [[range(10000, i => [(9999 - i) * 2, (9999 - i) * 2 + 2])], [[0, 20000]]]
        ],
        solutions: {
            CPP: `class Solution {
public:
    vector<vector<int>> combine(vector<vector<int>>& bookings) {
        sort(bookings.begin(), bookings.end());
        vector<vector<int>> taken;
        for (auto& booking : bookings) {
            if (!taken.empty() && booking[0] <= taken.back()[1]) taken.back()[1] = max(taken.back()[1], booking[1]);
            else taken.push_back(booking);
        }
        return taken;
    }
};`,
            JAVA: `class Solution {
    public int[][] combine(int[][] bookings) {
        Arrays.sort(bookings, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> taken = new ArrayList<>();
        for (int[] booking : bookings) {
            int[] last = taken.isEmpty() ? null : taken.get(taken.size() - 1);
            if (last != null && booking[0] <= last[1]) last[1] = Math.max(last[1], booking[1]);
            else taken.add(booking);
        }
        return taken.toArray(new int[0][]);
    }
}`,
            PYTHON: `class Solution:
    def combine(self, bookings: List[List[int]]) -> List[List[int]]:
        taken = []
        for start, end in sorted(bookings):
            if taken and start <= taken[-1][1]:
                taken[-1][1] = max(taken[-1][1], end)
            else:
                taken.append([start, end])
        return taken`
        }
    },
    {
        title: 'Tree Floor by Floor',
        tags: ['Binary Tree', 'Breadth-First Search'],
        difficulty: 'medium',
        description: `
Return the values of a binary tree floor by floor, starting at the \`root\`. Each floor is a list of its values from left to right.

In the examples, a tree is written floor by floor too, with \`null\` for a missing child.

### Example 1

- Input: \`root = [5, 2, 8, null, 3]\`
- Output: \`[[5], [2, 8], [3]]\`

### Example 2

- Input: \`root = []\`
- Output: \`[]\`

### Constraints

- The tree has between 0 and 2,000 nodes.
- Each value is between -1,000 and 1,000.
`,
        editorial: 'Keep a list of the nodes on the current floor. Write down their values, then replace the list with all of their children, from left to right.',
        stubs: {
            CPP: cpp('vector<vector<int>> floors(TreeNode* root)'),
            JAVA: java('List<List<Integer>> floors(TreeNode root)'),
            PYTHON: python('floors(self, root: Optional[TreeNode]) -> List[List[int]]')
        },
        tests: [
            [[[5, 2, 8, null, 3]], [[5], [2, 8], [3]]],
            [[[]], []],
            [[[1]], [[1]]],
            [[[1, 2, null, 3, null, 4]], [[1], [2], [3], [4]]],
            [[[-1, 0, 1, -2, null, null, 2]], [[-1], [0, 1], [-2, 2]]],
            [[range(1023, i => i % 1000)], range(10, floor => range(2 ** floor, i => (2 ** floor - 1 + i) % 1000))]
        ],
        solutions: {
            CPP: `class Solution {
public:
    vector<vector<int>> floors(TreeNode* root) {
        vector<vector<int>> result;
        vector<TreeNode*> level;
        if (root) level.push_back(root);
        while (!level.empty()) {
            vector<TreeNode*> next;
            result.emplace_back();
            for (TreeNode* node : level) {
                result.back().push_back(node->val);
                if (node->left) next.push_back(node->left);
                if (node->right) next.push_back(node->right);
            }
            level = next;
        }
        return result;
    }
};`,
            JAVA: `class Solution {
    public List<List<Integer>> floors(TreeNode root) {
        List<List<Integer>> result = new ArrayList<>();
        List<TreeNode> level = root == null ? List.of() : List.of(root);
        while (!level.isEmpty()) {
            List<Integer> values = new ArrayList<>();
            List<TreeNode> next = new ArrayList<>();
            for (TreeNode node : level) {
                values.add(node.val);
                if (node.left != null) next.add(node.left);
                if (node.right != null) next.add(node.right);
            }
            result.add(values);
            level = next;
        }
        return result;
    }
}`,
            PYTHON: `class Solution:
    def floors(self, root: Optional[TreeNode]) -> List[List[int]]:
        result = []
        level = [root] if root else []
        while level:
            result.append([node.val for node in level])
            level = [child for node in level for child in (node.left, node.right) if child]
        return result`
        }
    },
    {
        title: 'Count the Islands',
        tags: ['Depth-First Search', 'Graph', 'Matrix'],
        difficulty: 'medium',
        description: `
A map is a \`grid\` of characters: \`1\` is land and \`0\` is water. Land squares belong to the same island if they share a side. Squares that only touch at a corner don't.

Return the number of islands.

### Example 1

- Input: \`grid = [["1","1","0"], ["0","0","0"], ["0","1","1"]]\`
- Output: \`2\`

### Example 2

- Input: \`grid = [["1","0"], ["0","1"]]\`
- Output: \`2\`

### Constraints

- The grid has between 1 and 200 rows, and between 1 and 200 columns.
`,
        editorial: 'Look at every square. At land that has not been visited yet, count one island and visit everything connected to it. An own stack instead of recursion avoids problems with very large islands.',
        stubs: {
            CPP: cpp('int countIslands(vector<vector<char>>& grid)'),
            JAVA: java('int countIslands(char[][] grid)'),
            PYTHON: python('countIslands(self, grid: List[List[str]]) -> int')
        },
        tests: [
            [[[['1', '1', '0'], ['0', '0', '0'], ['0', '1', '1']]], 2],
            [[[['1', '0'], ['0', '1']]], 2],
            [[[['0']]], 0],
            [[[['1']]], 1],
            [[[['1', '1', '1'], ['1', '0', '1'], ['1', '1', '1']]], 1],
            [[[['1', '0', '1', '0', '1']]], 3],
            [[range(200, () => range(200, () => '1'))], 1],
            [[range(200, row => range(200, column => (row + column) % 2 ? '0' : '1'))], 20000]
        ],
        solutions: {
            CPP: `class Solution {
public:
    int countIslands(vector<vector<char>>& grid) {
        int islands = 0;
        for (int r = 0; r < (int) grid.size(); r++) for (int c = 0; c < (int) grid[0].size(); c++) {
            if (grid[r][c] != '1') continue;
            islands++;
            vector<pair<int, int>> todo{{r, c}};
            while (!todo.empty()) {
                auto [y, x] = todo.back();
                todo.pop_back();
                if (y < 0 || x < 0 || y >= (int) grid.size() || x >= (int) grid[0].size() || grid[y][x] != '1') continue;
                grid[y][x] = '0';
                todo.push_back({y + 1, x});
                todo.push_back({y - 1, x});
                todo.push_back({y, x + 1});
                todo.push_back({y, x - 1});
            }
        }
        return islands;
    }
};`,
            JAVA: `class Solution {
    public int countIslands(char[][] grid) {
        int islands = 0;
        for (int r = 0; r < grid.length; r++) for (int c = 0; c < grid[0].length; c++) {
            if (grid[r][c] != '1') continue;
            islands++;
            Deque<int[]> todo = new ArrayDeque<>();
            todo.push(new int[]{r, c});
            while (!todo.isEmpty()) {
                int[] square = todo.pop();
                int y = square[0], x = square[1];
                if (y < 0 || x < 0 || y >= grid.length || x >= grid[0].length || grid[y][x] != '1') continue;
                grid[y][x] = '0';
                todo.push(new int[]{y + 1, x});
                todo.push(new int[]{y - 1, x});
                todo.push(new int[]{y, x + 1});
                todo.push(new int[]{y, x - 1});
            }
        }
        return islands;
    }
}`,
            PYTHON: `class Solution:
    def countIslands(self, grid: List[List[str]]) -> int:
        islands = 0
        for r in range(len(grid)):
            for c in range(len(grid[0])):
                if grid[r][c] != "1":
                    continue
                islands += 1
                todo = [(r, c)]
                while todo:
                    y, x = todo.pop()
                    if 0 <= y < len(grid) and 0 <= x < len(grid[0]) and grid[y][x] == "1":
                        grid[y][x] = "0"
                        todo += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
        return islands`
        }
    },
    {
        title: 'Fewest Edits Between Words',
        tags: ['Dynamic Programming', 'String'],
        difficulty: 'hard',
        description: `
You want to turn the word \`source\` into the word \`wanted\`. One edit inserts a letter, deletes a letter, or replaces a letter with another one.

Return the smallest number of edits that is enough.

### Example 1

- Input: \`source = "planet", wanted = "plate"\`
- Output: \`2\`
- Replace \`n\` with \`t\`, then delete the \`t\` at the end.

### Example 2

- Input: \`source = "code", wanted = "code"\`
- Output: \`0\`

### Constraints

- Both words have between 1 and 500 lowercase letters.
`,
        editorial: 'Let `d[i][j]` be the answer for the first `i` letters of one word and the first `j` of the other. If their last letters are equal it is `d[i-1][j-1]`. Otherwise it is one more than the smallest of `d[i-1][j]`, `d[i][j-1]` and `d[i-1][j-1]`. One row at a time is enough.',
        stubs: {
            CPP: cpp('int fewestEdits(string source, string wanted)'),
            JAVA: java('int fewestEdits(String source, String wanted)'),
            PYTHON: python('fewestEdits(self, source: str, wanted: str) -> int')
        },
        tests: [
            [['planet', 'plate'], 2],
            [['code', 'code'], 0],
            [['a', 'b'], 1],
            [['kitten', 'sitting'], 3],
            [['a', 'abcdef'], 5],
            [['intention', 'execution'], 5],
            [['a'.repeat(500), 'b'.repeat(500)], 500],
            [['ab'.repeat(250), 'ba'.repeat(250)], 2]
        ],
        solutions: {
            CPP: `class Solution {
public:
    int fewestEdits(string source, string wanted) {
        vector<int> row(wanted.size() + 1);
        iota(row.begin(), row.end(), 0);
        for (size_t i = 1; i <= source.size(); i++) {
            int diagonal = row[0];
            row[0] = i;
            for (size_t j = 1; j <= wanted.size(); j++) {
                int above = row[j];
                row[j] = source[i - 1] == wanted[j - 1] ? diagonal : 1 + min({diagonal, above, row[j - 1]});
                diagonal = above;
            }
        }
        return row.back();
    }
};`,
            JAVA: `class Solution {
    public int fewestEdits(String source, String wanted) {
        int[] row = new int[wanted.length() + 1];
        for (int j = 0; j < row.length; j++) row[j] = j;
        for (int i = 1; i <= source.length(); i++) {
            int diagonal = row[0];
            row[0] = i;
            for (int j = 1; j < row.length; j++) {
                int above = row[j];
                row[j] = source.charAt(i - 1) == wanted.charAt(j - 1) ? diagonal : 1 + Math.min(diagonal, Math.min(above, row[j - 1]));
                diagonal = above;
            }
        }
        return row[row.length - 1];
    }
}`,
            PYTHON: `class Solution:
    def fewestEdits(self, source: str, wanted: str) -> int:
        row = list(range(len(wanted) + 1))
        for i, a in enumerate(source, 1):
            diagonal, row[0] = row[0], i
            for j, b in enumerate(wanted, 1):
                above = row[j]
                row[j] = diagonal if a == b else 1 + min(diagonal, above, row[j - 1])
                diagonal = above
        return row[-1]`
        }
    }
];
