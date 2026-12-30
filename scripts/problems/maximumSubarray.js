// Input: n on the first line, then n integers. The driver code around the user's
// solution (startSnippet and endSnippet) reads it and prints the answer.
// In Java, the driver's main method has to be in a class named Main.

module.exports = {
    number: 53, // on LeetCode
    title: 'Maximum Subarray',
    slug: 'maximum-subarray',
    tags: ['Array', 'Divide and Conquer', 'Dynamic Programming'],
    difficulty: 'medium',
    description: `
Given an integer array \`nums\`, find the contiguous subarray with the largest sum and return that sum.

The subarray must contain at least one number.

### Example 1

- Input: \`nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\`
- Output: \`6\`
- The subarray \`[4, -1, 2, 1]\` has the largest sum.

### Example 2

- Input: \`nums = [5]\`
- Output: \`5\`

### Constraints

- The array has between 1 and 100,000 numbers.
- Each number is between -10,000 and 10,000.
`,
    editorial: 'Keep the best sum that ends at the current number. It is either the number alone, or the number added to the previous best.',
    testCases: [
        { input: '9\n-2 1 -3 4 -1 2 1 -5 4', output: '6', isSample: true },
        { input: '1\n5', output: '5', isSample: true },
        { input: '5\n5 4 -1 7 8', output: '23' },
        { input: '4\n-8 -3 -6 -2', output: '-2' },
        { input: '6\n0 -1 0 -2 0 -3', output: '0' },
        { input: `100000\n${Array(100000).fill(10000).join(' ')}`, output: '1000000000' }
    ],
    codeStubs: [
        {
            language: 'CPP',
            startSnippet: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
`,
            userSnippet: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        // Write your code here
        return 0;
    }
};`,
            endSnippet: `int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int& x : nums) cin >> x;
    cout << Solution().maxSubArray(nums) << endl;
    return 0;
}`
        },
        {
            language: 'JAVA',
            startSnippet: `import java.io.*;
import java.util.*;
`,
            userSnippet: `class Solution {
    public int maxSubArray(int[] nums) {
        // Write your code here
        return 0;
    }
}`,
            endSnippet: `class Main {
    public static void main(String[] args) throws IOException {
        StreamTokenizer in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        in.nextToken();
        int[] nums = new int[(int) in.nval];
        for (int i = 0; i < nums.length; i++) {
            in.nextToken();
            nums[i] = (int) in.nval;
        }
        System.out.println(new Solution().maxSubArray(nums));
    }
}`
        },
        {
            language: 'PYTHON',
            startSnippet: `import sys
from typing import List
`,
            userSnippet: `class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        # Write your code here
        return 0`,
            endSnippet: `if __name__ == "__main__":
    data = sys.stdin.read().split()
    print(Solution().maxSubArray([int(x) for x in data[1:]]))`
        }
    ],
    solutions: {
        CPP: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int best = nums[0], current = 0;
        for (int x : nums) {
            current = max(current + x, x);
            best = max(best, current);
        }
        return best;
    }
};`,
        JAVA: `class Solution {
    public int maxSubArray(int[] nums) {
        int best = nums[0], current = 0;
        for (int x : nums) {
            current = Math.max(current + x, x);
            best = Math.max(best, current);
        }
        return best;
    }
}`,
        PYTHON: `class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        best, current = nums[0], 0
        for x in nums:
            current = max(current + x, x)
            best = max(best, current)
        return best`
    }
};
