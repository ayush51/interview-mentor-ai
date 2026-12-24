const py = (sig) => `class Solution:\n    def ${sig}:\n        `;
const java = (sig) => `class Solution {\n    public ${sig} {\n        \n    }\n}\n`;
const cpp = (sig) => `class Solution {\npublic:\n    ${sig} {\n        \n    }\n};\n`;

export const problems = [
  {
    id: 'two-sum', title: 'Two Sum', level: 'Easy', topic: 'Hash map',
    prompt: 'Given a list of integers and a target, return the positions of the two numbers that add up to the target. Exactly one pair works, and you cannot use the same element twice.',
    examples: [['nums = [2,7,11,15], target = 9', '[0,1]'], ['nums = [3,2,4], target = 6', '[1,2]']],
    starter: { python: py('twoSum(self, nums, target)'), java: java('int[] twoSum(int[] nums, int target)'), cpp: cpp('vector<int> twoSum(vector<int>& nums, int target)') },
  },
  {
    id: 'valid-parentheses', title: 'Valid Parentheses', level: 'Easy', topic: 'Stack',
    prompt: 'A string contains only the characters ()[]{}. Decide whether every bracket is closed by the same kind of bracket, in the correct order.',
    examples: [['s = "()[]{}"', 'true'], ['s = "(]"', 'false']],
    starter: { python: py('isValid(self, s)'), java: java('boolean isValid(String s)'), cpp: cpp('bool isValid(string s)') },
  },
  {
    id: 'add-two-numbers', title: 'Add Two Numbers', level: 'Medium', topic: 'Linked list',
    prompt: 'Two non-negative integers are stored as linked lists, one digit per node, least significant digit first. Return their sum in the same format.',
    examples: [['l1 = [2,4,3], l2 = [5,6,4]', '[7,0,8]'], ['l1 = [9,9], l2 = [1]', '[0,0,1]']],
    starter: { python: py('addTwoNumbers(self, l1, l2)'), java: java('ListNode addTwoNumbers(ListNode l1, ListNode l2)'), cpp: cpp('ListNode* addTwoNumbers(ListNode* l1, ListNode* l2)') },
  },
  {
    id: 'longest-substring', title: 'Longest Substring Without Repeats', level: 'Medium', topic: 'Sliding window',
    prompt: 'Return the length of the longest contiguous part of a string in which no character appears twice.',
    examples: [['s = "abcabcbb"', '3'], ['s = "bbbbb"', '1']],
    starter: { python: py('lengthOfLongestSubstring(self, s)'), java: java('int lengthOfLongestSubstring(String s)'), cpp: cpp('int lengthOfLongestSubstring(string s)') },
  },
  {
    id: 'longest-palindrome', title: 'Longest Palindromic Substring', level: 'Medium', topic: 'Two pointers',
    prompt: 'Return the longest contiguous part of a string that reads the same forwards and backwards. If several are equally long, any one is accepted.',
    examples: [['s = "babad"', '"bab"'], ['s = "cbbd"', '"bb"']],
    starter: { python: py('longestPalindrome(self, s)'), java: java('String longestPalindrome(String s)'), cpp: cpp('string longestPalindrome(string s)') },
  },
  {
    id: 'median-sorted-arrays', title: 'Median of Two Sorted Arrays', level: 'Hard', topic: 'Binary search',
    prompt: 'Given two sorted arrays of sizes m and n, return the median of all their values. Aim for O(log(m+n)) time.',
    examples: [['a = [1,3], b = [2]', '2.0'], ['a = [1,2], b = [3,4]', '2.5']],
    starter: { python: py('findMedianSortedArrays(self, a, b)'), java: java('double findMedianSortedArrays(int[] a, int[] b)'), cpp: cpp('double findMedianSortedArrays(vector<int>& a, vector<int>& b)') },
  },
];
