// Statements of the problems that LeetCode sells, in our own words. build.js adds the examples from specs.js.
// number, title, difficulty and tags are those of LeetCode, so that plans and searches find them.
// text has the statement, rules the constraints.

const problem = (number, title, difficulty, tags, text, rules) => ({ number, title, difficulty, tags, text, rules });

module.exports = {
    'alien-dictionary': problem(269, 'Alien Dictionary', 'hard', ['Depth-First Search', 'Breadth-First Search', 'Graph', 'Topological Sort', 'Array', 'String'],
        `A language uses the lowercase English letters, but in an order of its own. You get \`words\`, a list that is said to be sorted by that order, the way a dictionary is.

Return the letters that appear in \`words\` in an order that agrees with the list. If several orders do, return any of them. If none does, return an empty string.

A word that is the start of another one comes before it.`,
        ['`1 <= words.length <= 100`', '`1 <= words[i].length <= 100`', '`words[i]` has only lowercase English letters']),
    'armstrong-number': problem(1134, 'Armstrong Number', 'easy', ['Math'],
        `A number with \`k\` digits is an Armstrong number if the sum of its digits, each raised to the power of \`k\`, is the number itself. For example, \`153 = 1^3 + 5^3 + 3^3\`.

Return whether \`n\` is one.`,
        ['`1 <= n <= 10^8`']),
    'boundary-of-binary-tree': problem(545, 'Boundary of Binary Tree', 'medium', ['Tree', 'Depth-First Search', 'Binary Tree'],
        `Walk around the outside of a binary tree, counterclockwise from its root, and return the values that you pass:

1. The root.
2. The left edge from top to bottom. It starts at the left child of the root, and goes on to the left child of each node, or to the right child where there is no left one. The leaf at its end isn't part of it. Without a left child, the root has no left edge.
3. All leaves from left to right. The root doesn't count as one.
4. The right edge from bottom to top. It is like the left one, but starts at the right child of the root and prefers right children.`,
        ['The tree has 1 to `10^4` nodes', '`-1000 <= Node.val <= 1000`']),
    'buildings-with-an-ocean-view': problem(1762, 'Buildings With an Ocean View', 'medium', ['Stack', 'Array', 'Monotonic Stack'],
        `Buildings stand in a line, and the ocean is to the right of the last one. \`heights[i]\` is how high building \`i\` is. A building can see the ocean if every building to its right is lower than it.

Return the indexes of the buildings that can see the ocean, in increasing order.`,
        ['`1 <= heights.length <= 10^5`', '`1 <= heights[i] <= 10^9`']),
    'connecting-cities-with-minimum-cost': problem(1135, 'Connecting Cities With Minimum Cost', 'medium', ['Union Find', 'Graph', 'Minimum Spanning Tree', 'Heap (Priority Queue)'],
        `There are \`n\` cities, numbered from 1. For \`connections[i] = [a, b, cost]\`, you can build a road between the cities \`a\` and \`b\` for \`cost\`.

Return the least that it costs to build roads so that every city can be reached from every other one. If that isn't possible, return \`-1\`.`,
        ['`1 <= n <= 10^4`', '`1 <= connections.length <= 10^4`', '`1 <= a, b <= n` and `a != b`', '`0 <= cost <= 10^5`']),
    'encode-and-decode-strings': problem(271, 'Encode and Decode Strings', 'medium', ['Design', 'Array', 'String'],
        `Write two functions. \`encode\` turns a list of strings into a single string, and \`decode\` turns that string back into the same list.

The strings can have any characters, also those that you use to separate them. \`decode\` gets nothing but the encoded string, and runs in a new object: it can't use what \`encode\` has saved.`,
        ['`1 <= strs.length <= 200`', '`0 <= strs[i].length <= 200`', '`strs[i]` has printable ASCII characters']),
    'find-the-celebrity': problem(277, 'Find the Celebrity', 'medium', ['Graph', 'Two Pointers', 'Interactive'],
        `At a party with \`n\` people, numbered from 0, there may be a celebrity: someone whom all others know, but who knows none of them.

You can only ask one kind of question. \`knows(a, b)\` tells you whether person \`a\` knows person \`b\`. Return the number of the celebrity, or \`-1\` if there is none. Try to ask as few questions as you can.

The input has the answers to all questions: \`graph[a][b]\` is 1 if \`a\` knows \`b\`. Your code can't see it.`,
        ['`2 <= n <= 100`', '`graph[a][b]` is 0 or 1', 'Everybody knows themselves']),
    'find-the-index-of-the-large-integer': problem(1533, 'Find the Index of the Large Integer', 'medium', ['Array', 'Binary Search', 'Interactive'],
        `All numbers of a hidden array are the same, except for one that is larger. You can't read the array, only ask a \`reader\`:

- \`reader.length()\` returns the size of the array.
- \`reader.compareSub(l, r, x, y)\` compares the sum of the items from \`l\` to \`r\` with that of the items from \`x\` to \`y\`, both ends included. It returns 1 if the first sum is larger, \`-1\` if the second one is, and 0 if they are the same.

Return the index of the larger number. You may call \`compareSub\` at most 20 times.`,
        ['`2 <= arr.length <= 5 * 10^5`', '`1 <= arr[i] <= 100`']),
    'graph-valid-tree': problem(261, 'Graph Valid Tree', 'medium', ['Depth-First Search', 'Breadth-First Search', 'Union Find', 'Graph'],
        `A graph has \`n\` nodes, numbered from 0, and \`edges[i] = [a, b]\` connects the nodes \`a\` and \`b\` in both directions.

Return whether the graph is a tree: all nodes are connected, and there is no cycle.`,
        ['`1 <= n <= 2000`', '`0 <= edges.length <= 5000`', '`0 <= a, b < n` and `a != b`', 'No edge comes twice']),
    'implement-trie-ii-prefix-tree': problem(1804, 'Implement Trie II (Prefix Tree)', 'medium', ['Design', 'Trie', 'Hash Table', 'String'],
        `Write a class \`Trie\` that holds words, and can have the same one several times:

- \`Trie()\` starts without words.
- \`insert(word)\` adds a word.
- \`countWordsEqualTo(word)\` returns how often that word is in it.
- \`countWordsStartingWith(prefix)\` returns how many words in it start with \`prefix\`.
- \`erase(word)\` removes the word once.`,
        ['`1 <= word.length, prefix.length <= 2000`', 'All words have only lowercase English letters', 'At most `3 * 10^4` calls', 'A word that is erased is in the trie']),
    'inorder-successor-in-bst': problem(285, 'Inorder Successor in BST', 'medium', ['Tree', 'Depth-First Search', 'Binary Search Tree', 'Binary Tree'],
        `You get the root of a binary search tree and one of its nodes, \`p\`. Return the node with the smallest value that is larger than that of \`p\`, or \`null\` if there is none.`,
        ['The tree has 1 to `10^4` nodes', '`-10^5 <= Node.val <= 10^5`', 'All values are different']),
    'largest-bst-subtree': problem(333, 'Largest BST Subtree', 'medium', ['Tree', 'Depth-First Search', 'Binary Search Tree', 'Dynamic Programming', 'Binary Tree'],
        `A subtree is a node with everything below it. Of all subtrees of a binary tree that are search trees, find the largest one, and return how many nodes it has.

In a search tree, all values to the left of a node are smaller than its own, and all to the right are larger.`,
        ['The tree has 0 to `10^4` nodes', '`-10^4 <= Node.val <= 10^4`']),
    'longest-substring-with-at-most-k-distinct-characters': problem(340, 'Longest Substring with At Most K Distinct Characters', 'medium', ['Hash Table', 'String', 'Sliding Window'],
        `Return the length of the longest part of \`s\` without gaps that has at most \`k\` different characters.`,
        ['`1 <= s.length <= 5 * 10^4`', '`0 <= k <= 50`']),
    'longest-word-with-all-prefixes': problem(1858, 'Longest Word With All Prefixes', 'medium', ['Depth-First Search', 'Trie', 'Array', 'String'],
        `Find the longest word in \`words\` that you can type letter by letter so that what you have typed is in \`words\` after every letter. With \`["a", "ap", "app"]\`, that is \`"app"\`.

If several words have that length, return the one that comes first in a dictionary. If there is none, return an empty string.`,
        ['`1 <= words.length <= 10^5`', 'All words together have at most `10^5` letters', '`words[i]` has only lowercase English letters']),
    'maximum-size-subarray-sum-equals-k': problem(325, 'Maximum Size Subarray Sum Equals k', 'medium', ['Array', 'Hash Table', 'Prefix Sum'],
        `Return the length of the longest part of \`nums\` without gaps whose sum is \`k\`, or 0 if there is none.`,
        ['`1 <= nums.length <= 2 * 10^5`', '`-10^4 <= nums[i] <= 10^4`', '`-10^9 <= k <= 10^9`']),
    'median-of-a-row-wise-sorted-matrix': problem(2387, 'Median of a Row Wise Sorted Matrix', 'medium', ['Array', 'Binary Search', 'Matrix'],
        `Each row of \`grid\` is sorted from small to large, and the number of cells is odd. Return the median of all numbers in it.

Can you do it without looking at every cell?`,
        ['`1 <= grid.length, grid[i].length <= 500`, and both are odd', '`1 <= grid[i][j] <= 10^6`']),
    'meeting-rooms': problem(252, 'Meeting Rooms', 'easy', ['Array', 'Sorting'],
        `\`intervals[i] = [start, end]\` are the times of a meeting. Return whether one person could be at all meetings, from start to end.

A meeting may start at the moment that another one ends.`,
        ['`0 <= intervals.length <= 10^4`', '`0 <= start < end <= 10^6`']),
    'meeting-rooms-ii': problem(253, 'Meeting Rooms II', 'medium', ['Greedy', 'Array', 'Two Pointers', 'Prefix Sum', 'Sorting', 'Heap (Priority Queue)'],
        `\`intervals[i] = [start, end]\` are the times of a meeting. Return how many rooms are needed so that all of them can take place.

A room is free again at the moment that its meeting ends.`,
        ['`1 <= intervals.length <= 10^4`', '`0 <= start < end <= 10^6`']),
    'minimize-max-distance-to-gas-station': problem(774, 'Minimize Max Distance to Gas Station', 'hard', ['Array', 'Binary Search'],
        `\`stations\` has the positions of gas stations along a road, in increasing order. You can build \`k\` more, anywhere on the road, also between whole numbers.

Build them so that the largest distance between two neighboring stations is as small as possible, and return that distance. Answers within \`10^-5\` of the right one are accepted.`,
        ['`10 <= stations.length <= 2000`', '`0 <= stations[i] <= 10^8`', '`1 <= k <= 10^6`']),
    'minimum-cost-to-connect-sticks': problem(1167, 'Minimum Cost to Connect Sticks', 'medium', ['Greedy', 'Array', 'Heap (Priority Queue)'],
        `You have sticks of the lengths in \`sticks\`. Joining two of them gives a stick as long as both together, and costs that length.

Return the least that it costs to join all of them into one.`,
        ['`1 <= sticks.length <= 10^4`', '`1 <= sticks[i] <= 10^4`']),
    'minimum-window-subsequence': problem(727, 'Minimum Window Subsequence', 'hard', ['String', 'Dynamic Programming', 'Sliding Window'],
        `Return the shortest part of \`s1\` without gaps from which you can get \`s2\` by leaving out letters. The letters of \`s2\` have to come in the same order.

If several parts have that length, return the first one. If there is none, return an empty string.`,
        ['`1 <= s1.length <= 2 * 10^4`', '`1 <= s2.length <= 100`', 'Both have only lowercase English letters']),
    'number-of-connected-components-in-an-undirected-graph': problem(323, 'Number of Connected Components in an Undirected Graph', 'medium', ['Depth-First Search', 'Breadth-First Search', 'Union Find', 'Graph'],
        `A graph has \`n\` nodes, numbered from 0, and \`edges[i] = [a, b]\` connects the nodes \`a\` and \`b\` in both directions.

Return into how many separate parts the graph falls. A node without edges is a part of its own.`,
        ['`1 <= n <= 2000`', '`1 <= edges.length <= 5000`', '`0 <= a, b < n` and `a != b`', 'No edge comes twice']),
    'number-of-distinct-islands': problem(694, 'Number of Distinct Islands', 'medium', ['Depth-First Search', 'Breadth-First Search', 'Union Find', 'Hash Table', 'Hash Function'],
        `In \`grid\`, 1 is land and 0 is water. Cells of land that touch at a side belong to the same island.

Two islands are the same if you can move one onto the other without turning or mirroring it. Return how many different islands there are.`,
        ['`1 <= grid.length, grid[i].length <= 50`', '`grid[i][j]` is 0 or 1']),
    'number-of-distinct-substrings-in-a-string': problem(1698, 'Number of Distinct Substrings in a String', 'medium', ['Trie', 'String', 'Suffix Array', 'Hash Function', 'Rolling Hash'],
        `Return how many different strings you can cut out of \`s\` by removing any number of letters from its start and end. The empty string doesn't count.`,
        ['`1 <= s.length <= 500`', '`s` has only lowercase English letters']),
    'number-of-islands-ii': problem(305, 'Number of Islands II', 'hard', ['Union Find', 'Array', 'Hash Table'],
        `A map with \`m\` rows and \`n\` columns is all water. One after another, the cells \`positions[i] = [row, column]\` turn into land. A cell can come more than once, and then stays land.

Cells of land that touch at a side belong to the same island. Return how many islands there are after each step.`,
        ['`1 <= m, n, positions.length <= 10^4`', '`1 <= m * n <= 10^4`', '`0 <= row < m` and `0 <= column < n`']),
    'plus-one-linked-list': problem(369, 'Plus One Linked List', 'medium', ['Linked List', 'Math'],
        `The nodes of a linked list are the digits of a number, with the first digit at the head. Add one to the number, and return the head of the list.`,
        ['The list has 1 to 100 nodes', '`0 <= Node.val <= 9`', 'The number has no zeros at the start, unless it is 0']),
    'search-in-a-sorted-array-of-unknown-size': problem(702, 'Search in a Sorted Array of Unknown Size', 'medium', ['Array', 'Binary Search', 'Interactive'],
        `A hidden array is sorted from small to large, and has no number twice. You don't know its size. \`reader.get(i)\` returns the item at index \`i\`, or \`2147483647\` if the array ends before it.

Return the index of \`target\`, or \`-1\` if the array doesn't have it. Your code should take \`O(log n)\` time.`,
        ['`1 <= secret.length <= 10^4`', '`-10^4 <= secret[i], target <= 10^4`']),
    'two-sum-less-than-k': problem(1099, 'Two Sum Less Than K', 'easy', ['Array', 'Two Pointers', 'Binary Search', 'Sorting'],
        `Take two numbers at different indexes of \`nums\`. Return the largest sum of such a pair that is less than \`k\`, or \`-1\` if there is none.`,
        ['`1 <= nums.length <= 100`', '`1 <= nums[i] <= 1000`', '`1 <= k <= 2000`']),
    'walls-and-gates': problem(286, 'Walls and Gates', 'medium', ['Breadth-First Search', 'Array', 'Matrix'],
        `Each cell of \`rooms\` is one of these:

- \`-1\`: a wall
- \`0\`: a gate
- \`2147483647\`: an empty room

Write the distance to the nearest gate into every empty room. You can go up, down, left and right, but not through walls. A room that can't reach a gate stays as it is.

Change \`rooms\` itself. The method returns nothing.`,
        ['`1 <= rooms.length, rooms[i].length <= 250`'])
};
