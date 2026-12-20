const companyModel = require("../models/company.model")
const questionSourceModel = require("../models/questionSource.model")
const interviewQuestionModel = require("../models/interviewQuestion.model")

const SEED_COMPANIES = [
    {
        name: "Amazon",
        slug: "amazon",
        aliases: ["AWS", "Amazon SDE"],
        category: "global_tech",
        shortCode: "AMZ",
        displayOrder: 1,
        description: "Global cloud and e-commerce engineering interviews emphasizing DSA mastery, scalability, and Amazon Leadership Principles.",
        hiringTracks: ["SDE", "Intern", "Software Engineer"],
        officialPrepLinks: []
    },
    {
        name: "Google",
        slug: "google",
        aliases: ["Google SWE", "Alphabet"],
        category: "global_tech",
        shortCode: "GOOG",
        displayOrder: 2,
        description: "Algorithmic problem solving, clean modular coding, system design trade-offs, and Googleyness interviews.",
        hiringTracks: ["Software Engineer", "SDE", "Intern"],
        officialPrepLinks: [
            {
                title: "Preparing for Google Technical Internship Interviews (Official PDF)",
                url: "https://services.google.com/fh/files/misc/preparing_for_google_technical_internship_interviews.pdf"
            }
        ]
    },
    {
        name: "Meta",
        slug: "meta",
        aliases: ["Facebook", "Meta Platforms"],
        category: "global_tech",
        shortCode: "META",
        displayOrder: 3,
        description: "Speed-and-accuracy coding loops paired with product-oriented system design and engineering collaboration rounds.",
        hiringTracks: ["Software Engineer", "Intern"],
        officialPrepLinks: [
            {
                title: "Meta Software Engineering Full Loop Prep Guide (Official PDF)",
                url: "https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf"
            }
        ]
    },
    {
        name: "Apple",
        slug: "apple",
        aliases: ["Apple Inc"],
        category: "global_tech",
        shortCode: "AAPL",
        displayOrder: 4,
        description: "Strong computer science fundamentals, algorithms, memory awareness, and practical engineering craft.",
        hiringTracks: ["SDE", "Software Engineer", "Intern"],
        officialPrepLinks: []
    },
    {
        name: "Netflix",
        slug: "netflix",
        aliases: ["Netflix Engineering"],
        category: "global_tech",
        shortCode: "NFLX",
        displayOrder: 5,
        description: "Editorial preparation themes covering DSA problem solving, culture alignment, and engineering judgment.",
        hiringTracks: ["Software Engineer", "Intern"],
        officialPrepLinks: [
            {
                title: "Netflix New Grad Careers & Culture Guide",
                url: "https://jobs.netflix.com/careers/new-grads"
            }
        ]
    },
    {
        name: "Tata Consultancy Services (TCS)",
        slug: "tcs",
        aliases: ["TCS", "TCS NQT", "TCS Digital", "TCS Prime", "TCS Ninja"],
        category: "india_campus",
        shortCode: "TCS",
        displayOrder: 6,
        description: "Campus and NQT recruitment covering OS, OOP, Java, DBMS, coding fundamentals, and scenario-based HR rounds.",
        hiringTracks: ["Ninja", "Digital", "Prime", "Graduate / Fresher"],
        officialPrepLinks: [
            {
                title: "TCS All India NQT Hiring Overview (Official)",
                url: "https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring"
            }
        ]
    },
    {
        name: "Wipro",
        slug: "wipro",
        aliases: ["Wipro Limited", "Wipro NLTH", "Wipro Elite"],
        category: "india_campus",
        shortCode: "WIP",
        displayOrder: 7,
        description: "Campus and early-career technical rounds testing sorting algorithms, SQL queries, Java/JVM internals, and projects.",
        hiringTracks: ["Software Engineer", "Graduate Trainee", "Graduate / Fresher"],
        officialPrepLinks: []
    },
    {
        name: "Infosys",
        slug: "infosys",
        aliases: ["Infosys Limited", "Infosys SE", "Infosys SP"],
        category: "india_campus",
        shortCode: "INFY",
        displayOrder: 8,
        description: "System Engineer and campus assessments centered on SQL, DBMS normalization, SDLC, OOP, and communication.",
        hiringTracks: ["System Engineer", "Specialist Programmer", "Graduate / Fresher"],
        officialPrepLinks: []
    }
]

const SEED_SOURCES = [
    {
        sourceTitle: "Amazon Interview Experience for SDE-1 On-Campus (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-1-on-campus-5/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["amazon"]
    },
    {
        sourceTitle: "Amazon Interview Experience for SDE-I Off-Campus 2025 (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["amazon"]
    },
    {
        sourceTitle: "Google Interview Experience for Software Engineer SDE-2 2025 (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/google-interview-experience-for-software-engineer-sde-2-2025/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["google"]
    },
    {
        sourceTitle: "Preparing for Google Technical Internship Interviews",
        sourceUrl: "https://services.google.com/fh/files/misc/preparing_for_google_technical_internship_interviews.pdf",
        domain: "services.google.com",
        publisher: "Google Careers",
        sourceType: "official_resource",
        sourceCredibility: "Official employer preparation guidance",
        companySlugs: ["google"]
    },
    {
        sourceTitle: "Meta Software Engineer Candidate Interview Experience #9949 (InterviewQuery)",
        sourceUrl: "https://www.interviewquery.com/guides/meta-software-engineer/experiences/9949",
        domain: "interviewquery.com",
        publisher: "InterviewQuery",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["meta"]
    },
    {
        sourceTitle: "Meta SWE Full Loop Preparation Guide",
        sourceUrl: "https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf",
        domain: "d3no4ktch0fdq4.cloudfront.net",
        publisher: "Meta Careers",
        sourceType: "official_resource",
        sourceCredibility: "Official employer preparation guide",
        companySlugs: ["meta"]
    },
    {
        sourceTitle: "Apple Interview Experience SDE On-Campus 2024 (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/apple-interview-experience-sde-on-campus-2024/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["apple"]
    },
    {
        sourceTitle: "Netflix Recruitment Process & Curated Preparation Questions (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/netflix-recruitment-process/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "editorial_collection",
        sourceCredibility: "Editorially curated company preparation guide (not independently verified candidate evidence)",
        companySlugs: ["netflix"]
    },
    {
        sourceTitle: "Netflix New Grad Careers Page",
        sourceUrl: "https://jobs.netflix.com/careers/new-grads",
        domain: "jobs.netflix.com",
        publisher: "Netflix Jobs",
        sourceType: "official_resource",
        sourceCredibility: "Official employer new-grad hiring resource",
        companySlugs: ["netflix"]
    },
    {
        sourceTitle: "TCS NQT Digital Recruitment Process 2026 Student Experience Off-Campus (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/tcs-nqt-digital-recruitment-process-2026-final-year-student-experience-off-campus/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["tcs"]
    },
    {
        sourceTitle: "TCS All India NQT Hiring (Official)",
        sourceUrl: "https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring",
        domain: "tcs.com",
        publisher: "TCS Careers",
        sourceType: "official_resource",
        sourceCredibility: "Official employer assessment overview",
        companySlugs: ["tcs"]
    },
    {
        sourceTitle: "Wipro Interview Experience On-Campus (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/wipro-interview-experience-on-campus/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["wipro"]
    },
    {
        sourceTitle: "My Interview Experience Joining Wipro as a Junior Software Engineer (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/my-interview-experience-joining-wipro-as-a-junior-software-engineer/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["wipro"]
    },
    {
        sourceTitle: "Wipro Interview Experience Set 4 On-Campus (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/wipro-interview-experience-set-4-on-campus/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["wipro"]
    },
    {
        sourceTitle: "Infosys Interview Experience Campus System Engineer (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/infosys-interview-experience-campus-system-engineer/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["infosys"]
    },
    {
        sourceTitle: "Infosys Interview Experience for System Engineer 2025 (GeeksforGeeks)",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/infosys-interview-experience-for-system-engineer-2025/",
        domain: "geeksforgeeks.org",
        publisher: "GeeksforGeeks",
        sourceType: "candidate_reported",
        sourceCredibility: "Published candidate interview experience",
        companySlugs: ["infosys"]
    }
]

const SEED_QUESTIONS = [
    // ================= AMAZON =================
    {
        questionId: "amz-sliding-window-max",
        companySlugs: ["amazon"],
        questionTitle: "Sliding Window Maximum",
        questionText: "Given an integer array nums and a sliding window size K, find the maximum element in every contiguous subarray of size K.",
        shortAnswer: "Maintain a monotonic decreasing deque storing indices of useful elements inside the current window; the front of the deque holds the maximum for each completed window in O(n) time.",
        detailedExplanation: "A brute-force scan inspects K elements per window in O(n*K) time. Using a double-ended queue (deque), we keep indices in strictly decreasing order of their array values. Indices falling outside [i - K + 1, i] are popped from the front, and elements smaller than or equal to nums[i] are popped from the back before pushing i.",
        solutionApproach: [
            "Initialize an empty deque to store array indices and an output result list.",
            "Iterate index i from 0 to n - 1.",
            "Remove the front index if it is outside the current window (deque[0] <= i - k).",
            "While the deque is non-empty and nums[deque[last]] <= nums[i], pop from the back.",
            "Push current index i to the back of the deque.",
            "Once i >= k - 1, append nums[deque[0]] as the maximum of the current window."
        ],
        example: "Input: nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3\nWindow [1,3,-1] -> deque values [3,-1], max = 3\nWindow [3,-1,-3] -> deque [3,-1,-3], max = 3\nWindow [-1,-3,5] -> pop -3, -1, 3 -> deque [5], max = 5\nOutput: [3, 3, 5, 5, 6, 7]",
        programmingSolutions: {
            cpp: `#include <vector>
#include <deque>
using namespace std;

vector<int> maxSlidingWindow(const vector<int>& nums, int k) {
    deque<int> dq;
    vector<int> result;
    for (int i = 0; i < (int)nums.size(); ++i) {
        if (!dq.empty() && dq.front() <= i - k) dq.pop_front();
        while (!dq.empty() && nums[dq.back()] <= nums[i]) dq.pop_back();
        dq.push_back(i);
        if (i >= k - 1) result.push_back(nums[dq.front()]);
    }
    return result;
}`,
            java: `import java.util.*;

class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        if (nums == null || k <= 0) return new int[0];
        Deque<Integer> dq = new ArrayDeque<>();
        int[] res = new int[nums.length - k + 1];
        for (int i = 0; i < nums.length; i++) {
            while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
            dq.offerLast(i);
            if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
        }
        return res;
    }
}`,
            python: `from collections import deque

def max_sliding_window(nums, k):
    dq = deque()
    result = []
    for i, val in enumerate(nums):
        while dq and dq[0] <= i - k:
            dq.popleft()
        while dq and nums[dq[-1]] <= val:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            result.append(nums[dq[0]])
    return result`,
            javascript: `function maxSlidingWindow(nums, k) {
  const dq = [];
  const result = [];
  for (let i = 0; i < nums.length; i += 1) {
    while (dq.length && dq[0] <= i - k) dq.shift();
    while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();
    dq.push(i);
    if (i >= k - 1) result.push(nums[dq[0]]);
  }
  return result;
}`
        },
        timeComplexity: "O(n) — each element enters and leaves the deque at most once.",
        spaceComplexity: "O(k) auxiliary space for the deque (excluding output array).",
        edgeCases: [
            "k = 1 returns the original array.",
            "k = nums.length returns a single-element array containing the global max.",
            "Negative integers and duplicate maximum values."
        ],
        followUpQuestions: [
            "How would you solve this if you only had two stacks available?",
            "What changes if we need the median of each sliding window instead of the maximum?"
        ],
        role: "SDE",
        hiringTrack: "SDE",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Coding Round",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Hard",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-1-on-campus-5/"
    },
    {
        questionId: "amz-rotten-oranges",
        companySlugs: ["amazon"],
        questionTitle: "Rotten Oranges",
        questionText: "Given an m x n grid where 0 represents an empty cell, 1 represents a fresh orange, and 2 represents a rotten orange, return the minimum minutes elapsed until no fresh orange remains, or -1 if impossible.",
        shortAnswer: "Run multi-source Breadth-First Search (BFS) starting simultaneously from all initially rotten oranges, counting BFS levels as elapsed minutes until all reachable fresh oranges rot.",
        detailedExplanation: "Because rotting spreads simultaneously in 4 directions every minute from all rotten oranges, this models shortest unweighted graph distance from multiple sources. Enqueue every cell equal to 2 initially and count total fresh oranges (value 1). Expand minute by minute; decrement the fresh counter whenever a fresh neighbor turns 2.",
        solutionApproach: [
            "Scan the grid once to enqueue all coordinates with value 2 and count fresh oranges.",
            "If freshCount == 0, return 0 immediately.",
            "Run BFS level-by-level while the queue is non-empty and freshCount > 0.",
            "For each popped rotten cell, inspect up/down/left/right neighbors; if fresh (1), mark as 2, decrement freshCount, and push into queue.",
            "Increment minutes after processing each full BFS level.",
            "Return freshCount === 0 ? minutes : -1."
        ],
        example: "Input: [[2,1,1],[1,1,0],[0,1,1]]\nMinute 1: (0,1) and (1,0) rot.\nMinute 2: (0,2) and (1,1) rot.\nMinute 3: (2,1) rots.\nMinute 4: (2,2) rots.\nOutput: 4",
        programmingSolutions: {
            cpp: `#include <vector>
#include <queue>
using namespace std;

int orangesRotting(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size(), fresh = 0, minutes = 0;
    queue<pair<int, int>> q;
    for (int r = 0; r < rows; ++r) {
        for (int c = 0; c < cols; ++c) {
            if (grid[r][c] == 2) q.push({r, c});
            else if (grid[r][c] == 1) ++fresh;
        }
    }
    int dirs[4][2] = {{1,0},{-1,0},{0,1},{0,-1}};
    while (!q.empty() && fresh > 0) {
        int sz = q.size();
        while (sz--) {
            auto [r, c] = q.front(); q.pop();
            for (auto& d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1) {
                    grid[nr][nc] = 2;
                    --fresh;
                    q.push({nr, nc});
                }
            }
        }
        ++minutes;
    }
    return fresh == 0 ? minutes : -1;
}`,
            java: `import java.util.*;

class Solution {
    public int orangesRotting(int[][] grid) {
        int rows = grid.length, cols = grid[0].length, fresh = 0, minutes = 0;
        Queue<int[]> q = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 2) q.offer(new int[]{r, c});
                else if (grid[r][c] == 1) fresh++;
            }
        }
        int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
        while (!q.isEmpty() && fresh > 0) {
            int size = q.size();
            for (int i = 0; i < size; i++) {
                int[] curr = q.poll();
                for (int[] d : dirs) {
                    int nr = curr[0] + d[0], nc = curr[1] + d[1];
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        fresh--;
                        q.offer(new int[]{nr, nc});
                    }
                }
            }
            minutes++;
        }
        return fresh == 0 ? minutes : -1;
    }
}`,
            python: `from collections import deque

def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    q = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                q.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while q and fresh > 0:
        for _ in range(len(q)):
            r, c = q.popleft()
            for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1`,
            javascript: `function orangesRotting(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = [];
  let fresh = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh += 1;
    }
  }
  let minutes = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length > 0 && fresh > 0) {
    const levelSize = queue.length;
    for (let i = 0; i < levelSize; i += 1) {
      const [r, c] = queue.shift();
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh -= 1;
          queue.push([nr, nc]);
        }
      }
    }
    minutes += 1;
  }
  return fresh === 0 ? minutes : -1;
}`
        },
        timeComplexity: "O(rows × columns) — each grid cell is visited a constant number of times.",
        spaceComplexity: "O(rows × columns) for the BFS queue in the worst case.",
        edgeCases: [
            "Grid contains no fresh oranges initially -> return 0.",
            "Fresh orange surrounded completely by empty cells (0) -> return -1.",
            "Multiple initially rotten oranges in separate corners."
        ],
        followUpQuestions: [
            "How would you implement this without mutating the original input grid?",
            "How does the algorithm change if fresh oranges require 2 minutes from weak sources?"
        ],
        role: "SDE",
        hiringTrack: "SDE",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["DSA", "Trees and Graphs"],
        difficulty: "Medium",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/"
    },
    {
        questionId: "amz-lp-learn-be-curious",
        companySlugs: ["amazon"],
        questionTitle: "Leadership Principle — Learn and Be Curious",
        questionText: "Tell me about a time you had to learn something new to solve an unfamiliar problem.",
        shortAnswer: "Use a genuine personal story structured in STAR format highlighting how you identified knowledge gaps, researched reliable resources, applied the skill, and reflected on what you learned.",
        detailedExplanation: "Do NOT invent a fabricated story. Interviewers probe follow-up details deeply on Leadership Principles. Choose a real college project, internship bug, or hackathon problem where you encountered an unfamiliar technology or bottleneck and systematically closed the gap.",
        solutionApproach: [
            "Situation: Pick a specific real project or technical constraint you did not initially know how to solve.",
            "Task: Clarify your ownership and the timeline or requirement involved.",
            "Action: Explain concrete steps—reading official docs, testing a minimal prototype, benchmarking trade-offs.",
            "Result: Share the honest outcome (working feature, resolved bug, or lessons learned) without exaggerating metrics."
        ],
        example: "Framework Reminder: Replace placeholders strictly with your own real project (e.g., learning WebSockets or indexing SQL queries).",
        answerFramework: {
            situation: "Describe the unfamiliar technical challenge or problem context you encountered.",
            task: "Explain what you needed to deliver or fix and why existing knowledge was insufficient.",
            action: "Detail how you chose learning resources, broke the skill into small milestones, tested ideas, and applied them.",
            result: "State the verified outcome and one lasting engineering habit you kept afterward.",
            customizableSample: "[Customizable STAR Template] During [Project Name], we needed [technical capability I hadn't used before]. I broke the topic down using [official docs/prototype], validated edge cases locally, and shipped the solution while documenting lessons for teammates."
        },
        followUpQuestions: [
            "What would you approach differently if you had to learn that technology again?",
            "How did you validate that your newly learned approach would not introduce regressions?"
        ],
        role: "SDE",
        hiringTrack: "SDE",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Behavioral Interview",
        topics: ["HR and Behavioral", "Projects"],
        difficulty: "Easy",
        questionType: "hr_behavioral",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/amazon-interview-experience-for-sde-i-off-campus-2025/"
    },

    // ================= GOOGLE =================
    {
        questionId: "goog-two-sum-sorted",
        companySlugs: ["google"],
        questionTitle: "Two Sum in a Sorted Array (Unique Pairs)",
        questionText: "Given a sorted integer array and a target sum, find all unique pairs of numbers whose sum equals the target.",
        shortAnswer: "Use two converging pointers at left = 0 and right = n - 1, moving inward based on the current sum and skipping adjacent duplicate values whenever a valid pair is recorded.",
        detailedExplanation: "Because the array is already sorted, increasing left increases the sum and decreasing right decreases it. Unlike unsorted Two Sum (which needs a hash set), a sorted array lets us achieve O(1) auxiliary space. To guarantee unique pairs even with repeated numbers, skip equal values after recording a match.",
        solutionApproach: [
            "Initialize left = 0 and right = nums.length - 1.",
            "While left < right, compute sum = nums[left] + nums[right].",
            "If sum == target, record [nums[left], nums[right]], then advance left past duplicates and retreat right past duplicates.",
            "If sum < target, increment left; otherwise decrement right."
        ],
        example: "Input: nums = [1, 1, 2, 3, 4, 4, 5], target = 5\nleft=0(1), right=6(5) -> sum 6 > 5 -> right--\nleft=0(1), right=4(4) -> sum 5 == 5 -> record [1,4], skip duplicate 1s and 4s -> left=2, right=3 -> [2,3] -> Output: [[1,4], [2,3]]",
        programmingSolutions: {
            cpp: `#include <vector>
using namespace std;

vector<vector<int>> twoSumUniqueSorted(const vector<int>& nums, int target) {
    vector<vector<int>> pairs;
    int left = 0, right = (int)nums.size() - 1;
    while (left < right) {
        long long sum = (long long)nums[left] + nums[right];
        if (sum == target) {
            pairs.push_back({nums[left], nums[right]});
            int lVal = nums[left], rVal = nums[right];
            while (left < right && nums[left] == lVal) ++left;
            while (left < right && nums[right] == rVal) --right;
        } else if (sum < target) {
            ++left;
        } else {
            --right;
        }
    }
    return pairs;
}`,
            java: `import java.util.*;

class Solution {
    public List<int[]> twoSumUniqueSorted(int[] nums, int target) {
        List<int[]> res = new ArrayList<>();
        int left = 0, right = nums.length - 1;
        while (left < right) {
            long sum = (long) nums[left] + nums[right];
            if (sum == target) {
                res.add(new int[]{nums[left], nums[right]});
                int lVal = nums[left], rVal = nums[right];
                while (left < right && nums[left] == lVal) left++;
                while (left < right && nums[right] == rVal) right--;
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return res;
    }
}`,
            python: `def two_sum_unique_sorted(nums, target):
    pairs = []
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            pairs.append([nums[left], nums[right]])
            l_val, r_val = nums[left], nums[right]
            while left < right and nums[left] == l_val:
                left += 1
            while left < right and nums[right] == r_val:
                right -= 1
        elif s < target:
            left += 1
        else:
            right -= 1
    return pairs`,
            javascript: `function twoSumUniqueSorted(nums, target) {
  const pairs = [];
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) {
      pairs.push([nums[left], nums[right]]);
      const lVal = nums[left];
      const rVal = nums[right];
      while (left < right && nums[left] === lVal) left += 1;
      while (left < right && nums[right] === rVal) right -= 1;
    } else if (sum < target) {
      left += 1;
    } else {
      right -= 1;
    }
  }
  return pairs;
}`
        },
        timeComplexity: "O(n) — each pointer moves monotonically across the array at most once.",
        spaceComplexity: "O(1) auxiliary space (excluding returned output list).",
        edgeCases: [
            "Empty array or single-element array -> return [].",
            "Array with all identical elements like [2,2,2,2], target = 4 -> returns [[2,2]] once.",
            "32-bit integer overflow when adding extreme values (use 64-bit in C++/Java)."
        ],
        followUpQuestions: [
            "How would you return 1-based original indices instead of values?",
            "How does this extend to finding unique triplets (3Sum) or k-Sum?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "0-2 years",
        interviewRound: "Technical Interview",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Easy",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/google-interview-experience-for-software-engineer-sde-2-2025/"
    },
    {
        questionId: "goog-design-url-shortener",
        companySlugs: ["google"],
        questionTitle: "Design a URL Shortening Service",
        questionText: "Design a scalable service similar to a URL shortener supporting creation of short links and fast redirection to original URLs.",
        shortAnswer: "Expose POST /shorten and GET /:code endpoints backed by collision-free Base62 ID encoding (or counter ranges), relational/NoSQL key-value mapping, Redis read-through caching, and 301/302 redirects.",
        detailedExplanation: "This was reported as a candidate system-design discussion topic (not claimed as an official fixed Google rubric). Walk the interviewer from APIs and traffic estimates to ID generation, read-heavy caching, collision prevention, expiration, and horizontal database partitioning.",
        solutionApproach: [
            "Clarify requirements: custom aliases, link expiry TTL, read/write ratio (typically heavily read-skewed).",
            "Design core flow: Long URL -> validate & normalize -> generate unique short code -> store mapping -> GET /:code resolves cache/DB -> HTTP 302 (tracks analytics) or 301.",
            "ID generation options: distributed counter / Snowflake-style ID encoded in Base62 (guaranteed unique without retry) vs hash prefix + collision check.",
            "Storage & caching: Key-value or sharded table keyed by short_code with Redis/Memcached LRU cache for hot URLs.",
            "Reliability: Rate limiting on creation, safe URL validation to prevent open-redirect/phishing abuse, async click analytics queue."
        ],
        example: "Flow: POST { longUrl: 'https://example.com/very/long/path' } -> generates shortCode 'aB9k2P' -> stores 'aB9k2P -> longUrl' -> GET /aB9k2P checks Redis cache -> misses -> reads DB -> populates cache -> responds 302 Location: https://example.com/very/long/path.",
        timeComplexity: "O(1) expected read/write lookup with hash-partitioned DB + cache.",
        spaceComplexity: "Scales linearly with stored URL mappings (typically hundreds of bytes per record + analytics).",
        edgeCases: [
            "Duplicate submissions of the same long URL (idempotency vs unique per user).",
            "Hash collision if using truncated MD5/SHA-256 instead of unique counter ranges.",
            "Malformed or malicious URLs (javascript:, internal IPs)."
        ],
        followUpQuestions: [
            "When would you choose HTTP 301 vs 302 for the redirect?",
            "How would you handle a sudden 100x traffic spike on a single viral short link?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "0-2 years",
        interviewRound: "System Design",
        topics: ["DBMS", "Projects"],
        difficulty: "Medium",
        questionType: "system_design",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/google-interview-experience-for-software-engineer-sde-2-2025/"
    },

    // ================= META =================
    {
        questionId: "meta-next-permutation",
        companySlugs: ["meta"],
        questionTitle: "Next Permutation",
        questionText: "Given an integer array nums, rearrange its elements in-place into the lexicographically next greater permutation. If none exists, rearrange into the lowest possible order (sorted ascending).",
        shortAnswer: "Find the rightmost decreasing pair nums[i] < nums[i+1], swap nums[i] with the rightmost element strictly greater than it, and reverse the suffix from i + 1 to the end in O(n) time and O(1) space.",
        detailedExplanation: "Lexicographically next means changing the array as far to the right as possible while increasing its value minimally. If the entire suffix is descending, it has already exhausted its permutations, so reversing turns it back to ascending order.",
        solutionApproach: [
            "Scan from right to left for the first pivot index i where nums[i] < nums[i + 1].",
            "If i >= 0, scan from the right end to find the first index j where nums[j] > nums[i], and swap nums[i] and nums[j].",
            "Reverse the subarray nums[i + 1 ... n - 1] in-place (if i == -1, reverses the whole array)."
        ],
        example: "Dry Run: nums = [1, 3, 5, 4, 2]\n1. Rightmost nums[i] < nums[i+1]: i = 1 (nums[1] = 3 < 5).\n2. Rightmost element > 3 in suffix [5,4,2]: j = 3 (nums[3] = 4).\n3. Swap index 1 & 3 -> [1, 4, 5, 3, 2].\n4. Reverse suffix starting at index 2 -> [1, 4, 2, 3, 5].",
        programmingSolutions: {
            cpp: `#include <vector>
#include <algorithm>
using namespace std;

void nextPermutation(vector<int>& nums) {
    int i = (int)nums.size() - 2;
    while (i >= 0 && nums[i] >= nums[i + 1]) --i;
    if (i >= 0) {
        int j = (int)nums.size() - 1;
        while (nums[j] <= nums[i]) --j;
        swap(nums[i], nums[j]);
    }
    reverse(nums.begin() + i + 1, nums.end());
}`,
            java: `class Solution {
    public void nextPermutation(int[] nums) {
        int i = nums.length - 2;
        while (i >= 0 && nums[i] >= nums[i + 1]) i--;
        if (i >= 0) {
            int j = nums.length - 1;
            while (nums[j] <= nums[i]) j--;
            int tmp = nums[i];
            nums[i] = nums[j];
            nums[j] = tmp;
        }
        int l = i + 1, r = nums.length - 1;
        while (l < r) {
            int tmp = nums[l];
            nums[l++] = nums[r];
            nums[r--] = tmp;
        }
    }
}`,
            python: `def next_permutation(nums):
    i = len(nums) - 2
    while i >= 0 and nums[i] >= nums[i + 1]:
        i -= 1
    if i >= 0:
        j = len(nums) - 1
        while nums[j] <= nums[i]:
            j -= 1
        nums[i], nums[j] = nums[j], nums[i]
    left, right = i + 1, len(nums) - 1
    while left < right:
        nums[left], nums[right] = nums[right], nums[left]
        left += 1
        right -= 1`,
            javascript: `function nextPermutation(nums) {
  let i = nums.length - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) i -= 1;
  if (i >= 0) {
    let j = nums.length - 1;
    while (nums[j] <= nums[i]) j -= 1;
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  let left = i + 1;
  let right = nums.length - 1;
  while (left < right) {
    [nums[left], nums[right]] = [nums[right], nums[left]];
    left += 1;
    right -= 1;
  }
  return nums;
}`
        },
        timeComplexity: "O(n) — linear scan plus one in-place suffix reversal.",
        spaceComplexity: "O(1) — strictly in-place.",
        edgeCases: [
            "Strictly descending array like [3, 2, 1] wraps around to [1, 2, 3].",
            "Array containing duplicate numbers like [1, 5, 1] (use <= / >= carefully so equal values aren't swapped uselessly).",
            "Single element array [1] stays [1]."
        ],
        followUpQuestions: [
            "How would you compute the previous lexicographical permutation instead?",
            "Why must we use strict inequality when scanning for duplicate elements?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Coding Round",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Medium",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.interviewquery.com/guides/meta-software-engineer/experiences/9949"
    },
    {
        questionId: "meta-design-chat-service",
        companySlugs: ["meta"],
        questionTitle: "Design a Chat Service / Chat API",
        questionText: "Design a real-time chat service and API supporting 1-on-1 and group messaging, delivery status, offline notifications, and message ordering.",
        shortAnswer: "Combine persistent WebSocket gateway servers for real-time fan-out, REST endpoints for history sync, partitioned message storage keyed by (conversationId, sequenceId), and push notification workers for offline users.",
        detailedExplanation: "Cited from Meta's official SWE full-loop preparation guide as a representative design discussion. Focus on justifying engineering trade-offs (WebSockets vs long-polling, client/server message ordering, read receipts, and database partitioning) rather than claiming one fixed architecture.",
        solutionApproach: [
            "Data models: Users, Conversations, Participants, and Messages (partitioned by conversationId, ordered by monotonic sequence or Snowflake timestamp).",
            "API & Auth: Authenticated REST endpoints for fetching conversations/history + WebSocket upgrade for bidirectional real-time message delivery.",
            "Messaging flow: Sender pushes to Chat Gateway -> Service persists message & assigns ordering ID -> Pub/Sub / Session Router checks recipient WebSocket presence -> pushes live or dispatches to Push Notification Queue.",
            "Delivery & Ordering: Track per-message client_msg_id for deduplication and sent/delivered/read acknowledgments.",
            "Trade-offs: Explain WebSocket stateful connection scaling, Cassandra/DynamoDB-style wide-column write throughput vs relational consistency."
        ],
        example: "Trade-off example: Assigning sequence IDs per conversation on the server guarantees consistent message order across all devices even when sender clocks drift.",
        timeComplexity: "Sub-second real-time delivery for online peers; paginated cursor fetches for history.",
        spaceComplexity: "Horizontal storage partitioned by conversation_id with TTL/archival tiers.",
        edgeCases: [
            "Out-of-order arrival or duplicate retries on flaky mobile networks.",
            "Large group chats creating write fan-out spikes.",
            "Gateway server crash forcing WebSocket reconnection and missed-message catch-up."
        ],
        followUpQuestions: [
            "How would you sync missed messages cleanly when a user comes back online across two devices?",
            "How do group chats of 500+ members affect your fan-out strategy vs 1-on-1 chats?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "0-2 years",
        interviewRound: "System Design",
        topics: ["Computer Networks", "DBMS"],
        difficulty: "Hard",
        questionType: "system_design",
        provenanceType: "official_resource",
        provenanceLabel: "Official resource",
        sourceUrl: "https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf"
    },

    // ================= APPLE =================
    {
        questionId: "appl-jump-game",
        companySlugs: ["apple"],
        questionTitle: "Jump Game",
        questionText: "Given an integer array nums where each element represents your maximum forward jump length at that index, determine if you can reach the last index starting from index 0.",
        shortAnswer: "Use a single-pass greedy scan tracking the furthest reachable index: if any index i exceeds maxReach, return false; otherwise update maxReach = max(maxReach, i + nums[i]).",
        detailedExplanation: "Dynamic programming works in O(n²) or backward BFS, but greedy beats both in O(1) space. As long as index i is reachable (i <= maxReach), every position up to i + nums[i] becomes reachable too.",
        solutionApproach: [
            "Initialize maxReach = 0.",
            "Loop i from 0 to nums.length - 1.",
            "If i > maxReach, index i cannot be reached -> return false.",
            "Update maxReach = Math.max(maxReach, i + nums[i]).",
            "If maxReach >= nums.length - 1, return true early."
        ],
        example: "Input: [2, 3, 1, 1, 4]\ni=0: maxReach=2\ni=1: maxReach=max(2, 1+3)=4 >= 4 -> Output: true\nCounterexample: [3, 2, 1, 0, 4] stalls at i=3 (maxReach=3 < 4) -> false",
        programmingSolutions: {
            cpp: `#include <vector>
#include <algorithm>
using namespace std;

bool canJump(const vector<int>& nums) {
    int maxReach = 0;
    for (int i = 0; i < (int)nums.size(); ++i) {
        if (i > maxReach) return false;
        maxReach = max(maxReach, i + nums[i]);
        if (maxReach >= (int)nums.size() - 1) return true;
    }
    return true;
}`,
            java: `class Solution {
    public boolean canJump(int[] nums) {
        int maxReach = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > maxReach) return false;
            maxReach = Math.max(maxReach, i + nums[i]);
            if (maxReach >= nums.length - 1) return true;
        }
        return true;
    }
}`,
            python: `def can_jump(nums):
    max_reach = 0
    for i, step in enumerate(nums):
        if i > max_reach:
            return False
        max_reach = max(max_reach, i + step)
        if max_reach >= len(nums) - 1:
            return True
    return True`,
            javascript: `function canJump(nums) {
  let maxReach = 0;
  for (let i = 0; i < nums.length; i += 1) {
    if (i > maxReach) return false;
    maxReach = Math.max(maxReach, i + nums[i]);
    if (maxReach >= nums.length - 1) return true;
  }
  return true;
}`
        },
        timeComplexity: "O(n) single pass.",
        spaceComplexity: "O(1) auxiliary space.",
        edgeCases: [
            "Single-element array [0] -> already at last index, return true.",
            "Leading zero on multi-element array [0, 2, 3] -> stuck at index 0, return false.",
            "Large jump lengths exceeding array size."
        ],
        followUpQuestions: [
            "How would you find the minimum number of jumps required to reach the last index (Jump Game II)?"
        ],
        role: "SDE",
        hiringTrack: "SDE",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Coding Round",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Medium",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/apple-interview-experience-sde-on-campus-2024/"
    },
    {
        questionId: "appl-merge-sort",
        companySlugs: ["apple"],
        questionTitle: "Implement Merge Sort and Analyze Edge Cases",
        questionText: "Implement the Merge Sort algorithm and explain its time complexity, space complexity, stability, and edge cases.",
        shortAnswer: "Merge Sort recursively splits an array into halves until length <= 1 and merges pairs of sorted halves in O(n log n) guaranteed time using O(n) temporary space.",
        detailedExplanation: "Unlike Quick Sort, Merge Sort guarantees O(n log n) performance even on already-sorted or adversarial inputs and is naturally stable when equal elements from the left half are placed first during merging.",
        solutionApproach: [
            "Base case: arrays of length 0 or 1 are already sorted.",
            "Compute mid safely without overflow: left + floor((right - left) / 2).",
            "Recursively sort left half [left, mid] and right half [mid + 1, right].",
            "Merge both sorted halves using two pointers and a temporary buffer."
        ],
        example: "Input: [5, -1, 3, 3, 0]\nSplit -> [5,-1,3] & [3,0] -> sorted [-1,3,5] & [0,3] -> Merge -> [-1, 0, 3, 3, 5]",
        programmingSolutions: {
            cpp: `#include <vector>
using namespace std;

void mergeRanges(vector<int>& arr, int l, int m, int r) {
    vector<int> temp;
    temp.reserve(r - l + 1);
    int i = l, j = m + 1;
    while (i <= m && j <= r) {
        if (arr[i] <= arr[j]) temp.push_back(arr[i++]);
        else temp.push_back(arr[j++]);
    }
    while (i <= m) temp.push_back(arr[i++]);
    while (j <= r) temp.push_back(arr[j++]);
    for (int k = 0; k < (int)temp.size(); ++k) arr[l + k] = temp[k];
}

void mergeSort(vector<int>& arr, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(arr, l, m);
    mergeSort(arr, m + 1, r);
    mergeRanges(arr, l, m, r);
}`,
            java: `class Solution {
    public void mergeSort(int[] arr, int left, int right) {
        if (left >= right) return;
        int mid = left + (right - left) / 2;
        mergeSort(arr, left, mid);
        mergeSort(arr, mid + 1, right);
        merge(arr, left, mid, right);
    }

    private void merge(int[] arr, int left, int mid, int right) {
        int[] temp = new int[right - left + 1];
        int i = left, j = mid + 1, k = 0;
        while (i <= mid && j <= right) {
            temp[k++] = (arr[i] <= arr[j]) ? arr[i++] : arr[j++];
        }
        while (i <= mid) temp[k++] = arr[i++];
        while (j <= right) temp[k++] = arr[j++];
        System.arraycopy(temp, 0, arr, left, temp.length);
    }
}`,
            python: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged`,
            javascript: `function mergeSort(arr) {
  if (arr.length <= 1) return arr.slice();
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid));
  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) out.push(left[i++]);
    else out.push(right[j++]);
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}`
        },
        timeComplexity: "O(n log n) best, average, and worst case.",
        spaceComplexity: "O(n) auxiliary buffer + O(log n) recursion stack.",
        edgeCases: [
            "Empty array [] and single-element array [42].",
            "Duplicate keys (preserving stability via <= comparison).",
            "Negative integers and already-sorted / reverse-sorted inputs."
        ],
        followUpQuestions: [
            "Why is Merge Sort often preferred over Quick Sort for sorting linked lists?",
            "How would you sort a file too large to fit into main memory (External Merge Sort)?"
        ],
        role: "SDE",
        hiringTrack: "SDE",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Easy",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/apple-interview-experience-sde-on-campus-2024/"
    },

    // ================= NETFLIX =================
    {
        questionId: "nflx-triplet-sum",
        companySlugs: ["netflix"],
        questionTitle: "Find a Triplet with a Given Sum",
        questionText: "Given an integer array and a target value, determine whether three elements exist whose sum equals the target (and return one or unique triplets).",
        shortAnswer: "Sort the array in O(n log n), fix the first element nums[i], and run two pointers left = i + 1 and right = n - 1 on the remaining subarray to locate target - nums[i] in O(n²) total time.",
        detailedExplanation: "Listed on GeeksforGeeks' editorially curated Netflix recruitment preparation collection (not claimed as an independently verified candidate interview report). Sorting enables monotonic two-pointer searching for each outer index i while skipping duplicates when unique triplets are desired.",
        solutionApproach: [
            "Sort the input array in ascending order.",
            "Loop i from 0 to n - 3 (skip duplicate nums[i] if finding unique triplets).",
            "Set left = i + 1 and right = n - 1.",
            "Compute sum = nums[i] + nums[left] + nums[right]. If equal to target, return the triplet; if smaller, increment left; if larger, decrement right."
        ],
        example: "Input: nums = [12, 3, 4, 1, 6, 9], target = 24\nSorted: [1, 3, 4, 6, 9, 12]\nAt i=1 (3): left=4(9), right=5(12) -> 3 + 9 + 12 = 24 -> Output: [3, 9, 12]",
        programmingSolutions: {
            cpp: `#include <vector>
#include <algorithm>
using namespace std;

vector<int> findTripletSum(vector<int> nums, int target) {
    sort(nums.begin(), nums.end());
    int n = nums.size();
    for (int i = 0; i < n - 2; ++i) {
        int l = i + 1, r = n - 1;
        while (l < r) {
            long long sum = (long long)nums[i] + nums[l] + nums[r];
            if (sum == target) return {nums[i], nums[l], nums[r]};
            if (sum < target) ++l;
            else --r;
        }
    }
    return {};
}`,
            java: `import java.util.*;

class Solution {
    public int[] findTripletSum(int[] nums, int target) {
        Arrays.sort(nums);
        for (int i = 0; i < nums.length - 2; i++) {
            int l = i + 1, r = nums.length - 1;
            while (l < r) {
                long sum = (long) nums[i] + nums[l] + nums[r];
                if (sum == target) return new int[]{nums[i], nums[l], nums[r]};
                if (sum < target) l++;
                else r--;
            }
        }
        return new int[0];
    }
}`,
            python: `def find_triplet_sum(nums, target):
    arr = sorted(nums)
    n = len(arr)
    for i in range(n - 2):
        left, right = i + 1, n - 1
        while left < right:
            total = arr[i] + arr[left] + arr[right]
            if total == target:
                return [arr[i], arr[left], arr[right]]
            if total < target:
                left += 1
            else:
                right -= 1
    return []`,
            javascript: `function findTripletSum(nums, target) {
  const arr = [...nums].sort((a, b) => a - b);
  for (let i = 0; i < arr.length - 2; i += 1) {
    let left = i + 1;
    let right = arr.length - 1;
    while (left < right) {
      const sum = arr[i] + arr[left] + arr[right];
      if (sum === target) return [arr[i], arr[left], arr[right]];
      if (sum < target) left += 1;
      else right -= 1;
    }
  }
  return [];
}`
        },
        timeComplexity: "O(n²) — dominated by nested two-pointer scans after O(n log n) sorting.",
        spaceComplexity: "Implementation-dependent sorting space (O(log n) to O(n) depending on sort algorithm / copy).",
        edgeCases: [
            "Fewer than 3 elements in the input -> return empty result.",
            "Same element must not be reused unless it appears multiple times in the array.",
            "Duplicate triplets when returning all solutions."
        ],
        followUpQuestions: [
            "How would you return all unique triplets without duplicates?",
            "Can you solve 3Sum without sorting the input array?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Coding Round",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Medium",
        questionType: "coding",
        provenanceType: "editorial_collection",
        provenanceLabel: "Editorial question collection",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/netflix-recruitment-process/"
    },
    {
        questionId: "nflx-why-netflix",
        companySlugs: ["netflix"],
        questionTitle: "Why Do You Want to Work at Netflix?",
        questionText: "Why do you want to work at Netflix, and how do your engineering background and values align with the team?",
        shortAnswer: "Connect genuine interest in Netflix's engineering/product challenges with your concrete technical skills, real projects, and what you aim to learn and contribute—without inventing generic praise.",
        detailedExplanation: "This HR preparation prompt comes from GeeksforGeeks' editorial Netflix recruitment guide alongside Netflix's New Grad Careers resource. Avoid reciting slogans; show authentic technical curiosity (streaming reliability, personalization systems, developer tooling) backed by projects you actually built.",
        solutionApproach: [
            "1. Authentic hook: Mention a real engineering challenge or Netflix tech blog topic you genuinely explored.",
            "2. Skills & Proof: Tie 2–3 core skills you possess directly to projects you shipped.",
            "3. Culture alignment: Speak honestly about ownership, direct feedback, and learning autonomy.",
            "4. Contribution: Describe what you hope to learn and contribute in your first year."
        ],
        example: "Framework Reminder: Tailor the bracketed sections strictly to your real projects and engineering interests.",
        answerFramework: {
            situation: "What drew you specifically to Netflix's engineering domain or new-grad team.",
            task: "The technical strengths you bring (e.g., distributed backends, frontend performance, data workflows).",
            action: "A real project where you took independent ownership and navigated technical trade-offs.",
            result: "How that prepares you to contribute thoughtfully while growing with the team.",
            customizableSample: "[Customizable Framework] I enjoy working on [performance-sensitive UIs / resilient backend services], which I practiced in [Real Project Name]. Exploring [Netflix Tech Blog / Jobs New Grad focus] resonated because of its emphasis on high ownership and pragmatic engineering trade-offs."
        },
        followUpQuestions: [
            "Tell me about a time you gave or received constructive, direct feedback on code or design."
        ],
        role: "Software Engineer",
        hiringTrack: "Intern",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "HR Interview",
        topics: ["HR and Behavioral", "Projects"],
        difficulty: "Easy",
        questionType: "hr_behavioral",
        provenanceType: "editorial_collection",
        provenanceLabel: "Editorial question collection",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/netflix-recruitment-process/"
    },

    // ================= TCS =================
    {
        questionId: "tcs-multithreading",
        companySlugs: ["tcs"],
        questionTitle: "What is Multithreading and What Are Its Advantages?",
        questionText: "Explain multithreading, how threads differ from processes, the difference between concurrency and parallelism, and the key advantages of multithreading.",
        shortAnswer: "Multithreading allows a single process to run multiple lightweight execution paths (threads) sharing code, heap, and open files while keeping separate registers and stacks, improving responsiveness and resource efficiency.",
        detailedExplanation: "A process is an isolated program instance with its own virtual address space, whereas threads are smaller units inside a process that share memory. Concurrency means managing multiple overlapping tasks (even via time-slicing on one CPU core), while parallelism means executing multiple threads simultaneously across multiple CPU cores.",
        solutionApproach: [
            "Define thread vs process (shared heap/code vs separate call stack & program counter).",
            "List key advantages: UI responsiveness during I/O, lower context-switch overhead than processes, better CPU/resource utilization, structured concurrency.",
            "Contrast Concurrency (interleaved progress on 1+ cores) vs Parallelism (simultaneous execution on multi-core CPUs).",
            "Mention safety caveats: race conditions, synchronization/locks, and deadlocks."
        ],
        example: "Real-world example: A web server handling incoming HTTP requests on worker threads while a background thread flushes analytics logs, or a UI app rendering animations on the main thread while fetching API data on a worker thread.",
        followUpQuestions: [
            "What is a race condition and how do mutexes/synchronized blocks prevent it?",
            "Difference between Thread class and Runnable interface in Java?"
        ],
        role: "Graduate / Fresher",
        hiringTrack: "Digital",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["Operating Systems", "Java", "OOP"],
        difficulty: "Easy",
        questionType: "theoretical",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/tcs-nqt-digital-recruitment-process-2026-final-year-student-experience-off-campus/"
    },
    {
        questionId: "tcs-deadlock",
        companySlugs: ["tcs"],
        questionTitle: "What is Deadlock and How Can It Be Prevented?",
        questionText: "Define deadlock in operating systems, list the four necessary Coffman conditions, and explain how deadlock can be prevented or avoided.",
        shortAnswer: "Deadlock is a state where two or more threads or processes block forever because each holds at least one resource while waiting for another resource held by a different process in the cycle.",
        detailedExplanation: "All four Coffman conditions must hold simultaneously for a deadlock to occur: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Breaking any single one of these four conditions guarantees deadlock prevention.",
        solutionApproach: [
            "Define deadlock clearly with a two-thread, two-lock example (Thread A holds Lock 1 wants Lock 2; Thread B holds Lock 2 wants Lock 1).",
            "State the 4 necessary conditions: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, (4) Circular Wait.",
            "Explain prevention by breaking Circular Wait (enforce global lock acquisition ordering), Hold & Wait (request all locks upfront atomically), or using timeouts / Banker's Algorithm for avoidance."
        ],
        example: "Prevention Example: If every thread always acquires Resource A before Resource B (strict lock ordering), Circular Wait becomes impossible and neither thread deadlocks.",
        followUpQuestions: [
            "What is the difference between deadlock prevention and deadlock avoidance (Banker's Algorithm)?",
            "How does starvation differ from deadlock?"
        ],
        role: "Graduate / Fresher",
        hiringTrack: "Digital",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["Operating Systems"],
        difficulty: "Easy",
        questionType: "theoretical",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/tcs-nqt-digital-recruitment-process-2026-final-year-student-experience-off-campus/"
    },
    {
        questionId: "tcs-learn-skill-one-week",
        companySlugs: ["tcs"],
        questionTitle: "Handling a Project With Unfamiliar Skills in One Week",
        questionText: "What would you do if you were assigned a project requiring skills you did not have and had only one week to learn?",
        shortAnswer: "Clarify exact project deliverables first, prioritize only the must-know concepts from official documentation, build a quick working prototype, seek timely mentor feedback, and give transparent progress updates.",
        detailedExplanation: "This scenario-based HR/Managerial question evaluates adaptability, structured learning, honesty, and teamwork. Customize the response using real technologies you are comfortable learning rapidly—never claim unrealistic mastery of everything in 7 days.",
        solutionApproach: [
            "Step 1 (Scope): Break the assignment into essential deliverables vs optional polish.",
            "Step 2 (Focused Learning): Study official documentation/core guides specifically for the required stack.",
            "Step 3 (Hands-on Validation): Build a small working proof-of-concept and test edge cases early.",
            "Step 4 (Communication): Pair or ask targeted questions from senior teammates rather than staying silently stuck, and share daily status."
        ],
        example: "Adaptable for Ninja, Digital, or Prime tracks—align with how you actually learned a framework or language in a college sprint.",
        answerFramework: {
            situation: "Assigned an urgent one-week task requiring an unfamiliar tool or framework.",
            task: "Ramp up fast enough to deliver reliable core functionality on time.",
            action: "Prioritize core requirements, study official docs, prototype quickly, seek targeted guidance, and report blockers early.",
            result: "Shipped within scope with clean code and transparent communication.",
            customizableSample: "\"First, I would understand the project requirements and identify the specific skills needed for my assigned tasks. I would divide the learning into priorities, use official documentation and relevant learning resources, and create a small practical implementation to test my understanding. I would communicate with my team, seek guidance from experienced colleagues where required, provide regular updates, and focus on delivering the assigned work within the deadline.\" (Tailor to your real tools and strengths.)"
        },
        followUpQuestions: [
            "Tell me about a time you actually missed or nearly missed a tight deadline and how you handled it."
        ],
        role: "Graduate / Fresher",
        hiringTrack: "Ninja",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "HR Interview",
        topics: ["HR and Behavioral", "Projects"],
        difficulty: "Easy",
        questionType: "hr_behavioral",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/tcs-nqt-digital-recruitment-process-2026-final-year-student-experience-off-campus/"
    },

    // ================= WIPRO =================
    {
        questionId: "wipro-quick-sort",
        companySlugs: ["wipro"],
        questionTitle: "Explain and Implement Quick Sort",
        questionText: "Explain how Quick Sort works, implement it cleanly, and discuss pivot selection and worst-case vs average-case complexity.",
        shortAnswer: "Quick Sort selects a pivot, partitions the array so elements <= pivot sit on its left and > pivot on its right, and recursively sorts both partitions in O(n log n) average time.",
        detailedExplanation: "Quick Sort sorts in-place with good cache locality. However, always picking the first or last element on an already-sorted array causes unbalanced O(n²) partitions; randomized or median-of-three pivot selection avoids consistent worst-case degradation.",
        solutionApproach: [
            "Choose a pivot element (e.g., last element or randomized index).",
            "Partition the subarray [low, high]: maintain index i of smaller-element boundary and swap elements <= pivot before i.",
            "Place pivot at its final sorted position p = i + 1.",
            "Recursively quickSort [low, p - 1] and [p + 1, high]."
        ],
        example: "Input: [10, 7, 8, 9, 1, 5] (pivot = 5)\nAfter partition -> [1, 5, 8, 9, 10, 7], pivot at index 1\nRecurse on [1] and [8,9,10,7] -> Output: [1, 5, 7, 8, 9, 10]",
        programmingSolutions: {
            cpp: `#include <vector>
#include <algorithm>
using namespace std;

int partitionLomuto(vector<int>& arr, int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; ++j) {
        if (arr[j] <= pivot) swap(arr[++i], arr[j]);
    }
    swap(arr[i + 1], arr[high]);
    return i + 1;
}

void quickSort(vector<int>& arr, int low, int high) {
    if (low < high) {
        int p = partitionLomuto(arr, low, high);
        quickSort(arr, low, p - 1);
        quickSort(arr, p + 1, high);
    }
}`,
            java: `class Solution {
    public void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int p = partition(arr, low, high);
            quickSort(arr, low, p - 1);
            quickSort(arr, p + 1, high);
        }
    }

    private int partition(int[] arr, int low, int high) {
        int pivot = arr[high], i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                int tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = tmp;
        return i + 1;
    }
}`,
            python: `def quick_sort(arr, low=0, high=None):
    if high is None:
        high = len(arr) - 1
    if low < high:
        pivot = arr[high]
        i = low - 1
        for j in range(low, high):
            if arr[j] <= pivot:
                i += 1
                arr[i], arr[j] = arr[j], arr[i]
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        p = i + 1
        quick_sort(arr, low, p - 1)
        quick_sort(arr, p + 1, high)
    return arr`,
            javascript: `function quickSort(arr, low = 0, high = arr.length - 1) {
  if (low < high) {
    const pivot = arr[high];
    let i = low - 1;
    for (let j = low; j < high; j += 1) {
      if (arr[j] <= pivot) {
        i += 1;
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
    [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
    const p = i + 1;
    quickSort(arr, low, p - 1);
    quickSort(arr, p + 1, high);
  }
  return arr;
}`
        },
        timeComplexity: "Average O(n log n); Worst-case O(n²) on unbalanced partitions.",
        spaceComplexity: "Average recursion stack O(log n); Worst-case O(n).",
        edgeCases: [
            "Already sorted or reverse-sorted arrays triggering O(n²) without randomized/median-of-three pivots.",
            "Arrays where all elements are identical.",
            "Empty or 1-element arrays."
        ],
        followUpQuestions: [
            "Is Quick Sort stable? Why or why not?",
            "How does Hoare's partitioning differ from Lomuto's partitioning?"
        ],
        role: "Graduate Trainee",
        hiringTrack: "Graduate Trainee",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["DSA", "Arrays and Strings"],
        difficulty: "Medium",
        questionType: "coding",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/wipro-interview-experience-on-campus/"
    },
    {
        questionId: "wipro-second-highest-salary",
        companySlugs: ["wipro"],
        questionTitle: "SQL Query to Find the Second-Highest Salary",
        questionText: "Write an SQL query to retrieve the second-highest distinct salary from an employees table, and explain how duplicate salaries are handled.",
        shortAnswer: "Use DENSE_RANK() OVER (ORDER BY salary DESC) in a subquery/CTE and filter WHERE salary_rank = 2 (or MAX(salary) WHERE salary < (SELECT MAX(salary) FROM employees) for older SQL engines).",
        detailedExplanation: "Using LIMIT 1 OFFSET 1 fails when two employees tie for the highest salary, because OFFSET 1 returns the duplicate top salary instead of the second distinct value. DENSE_RANK() assigns rank 1 to all top salaries and rank 2 to the next distinct salary (note: window functions require MySQL 8+, PostgreSQL, SQL Server, or Oracle).",
        solutionApproach: [
            "Compute DENSE_RANK() OVER (ORDER BY salary DESC) inside a derived table or CTE.",
            "Filter WHERE salary_rank = 2 (use DISTINCT if multiple employees share that second salary).",
            "Mention portable aggregate fallback: SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)."
        ],
        example: "Employees: [90000, 90000, 75000, 60000]\nDENSE_RANK -> 90000 (rank 1), 90000 (rank 1), 75000 (rank 2) -> Output: 75000",
        sqlSnippet: `SELECT DISTINCT salary
FROM (
    SELECT salary,
           DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank
    FROM employees
) AS ranked
WHERE salary_rank = 2;`,
        timeComplexity: "O(n log n) sort scan without descending salary index.",
        spaceComplexity: "Depends on DB sort buffer / window evaluation.",
        edgeCases: [
            "All employees have the exact same salary -> returns empty set (or NULL with MAX fallback).",
            "Fewer than 2 rows in employees table.",
            "Multiple employees tied at the highest or second-highest salary."
        ],
        followUpQuestions: [
            "What is the difference between ROW_NUMBER(), RANK(), and DENSE_RANK()?",
            "How would you generalize this to find the Nth highest distinct salary per department?"
        ],
        role: "Software Engineer",
        hiringTrack: "Software Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["SQL", "DBMS"],
        difficulty: "Easy",
        questionType: "sql",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/my-interview-experience-joining-wipro-as-a-junior-software-engineer/"
    },
    {
        questionId: "wipro-jvm-platform-independence",
        companySlugs: ["wipro"],
        questionTitle: "What is JVM and How Does Java Achieve Platform Independence?",
        questionText: "Explain what the Java Virtual Machine (JVM) is and how Java achieves its 'Write Once, Run Anywhere' platform independence.",
        shortAnswer: "The Java compiler (javac) compiles .java source files into platform-neutral bytecode (.class), and a platform-specific JVM translates and executes that bytecode on the host OS and hardware.",
        detailedExplanation: "Because C/C++ compilers output native machine instructions tied to a specific OS/CPU architecture, binaries cannot run across platforms without recompiling. Java decouples compilation from execution: bytecode targets the JVM specification, while Windows, Linux, and macOS each provide a compatible JVM runtime (JVM itself is platform-dependent; bytecode is platform-independent).",
        solutionApproach: [
            "Explain compilation step: .java -> javac -> .class bytecode.",
            "Explain execution step: ClassLoader loads bytecode -> Bytecode Verifier checks safety -> Interpreter + JIT compiler execute native instructions on host CPU.",
            "Clarify the classic nuance: Java bytecode is platform-independent, while the JVM implementation itself is platform-specific.",
            "Briefly distinguish JDK (compiler + dev tools + JRE), JRE (JVM + core libraries), and JVM (execution engine)."
        ],
        example: "A .class file compiled on Windows can execute unchanged on Linux as long as a compatible Linux JVM is installed.",
        followUpQuestions: [
            "What is the difference between JDK, JRE, and JVM?",
            "What does the JIT (Just-In-Time) compiler do inside the JVM?"
        ],
        role: "Graduate / Fresher",
        hiringTrack: "Graduate Trainee",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["Java", "OOP"],
        difficulty: "Easy",
        questionType: "theoretical",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/wipro-interview-experience-set-4-on-campus/"
    },

    // ================= INFOSYS =================
    {
        questionId: "infy-top-3-students-sql",
        companySlugs: ["infosys"],
        questionTitle: "SQL Query to Retrieve Top Three Students in Descending Order",
        questionText: "Write an SQL query to retrieve the top three rows from a students table sorted in descending order of marks, and discuss dialect differences and ties.",
        shortAnswer: "Order rows with ORDER BY marks DESC and limit output using LIMIT 3 in MySQL/PostgreSQL (or SELECT TOP 3 in SQL Server / FETCH FIRST 3 ROWS ONLY in Oracle/ANSI SQL).",
        detailedExplanation: "This checks basic ORDER BY + row-limiting syntax along with practical awareness of SQL dialects and tie-breaking when two students share third place.",
        solutionApproach: [
            "Use ORDER BY marks DESC to place highest scores first.",
            "Apply LIMIT 3 (MySQL, PostgreSQL, SQLite) to return at most 3 rows.",
            "Note dialect variations: SELECT TOP 3 (SQL Server) and FETCH FIRST 3 ROWS ONLY (Oracle 12c+, standard ANSI SQL).",
            "Clarify tie handling with the interviewer: if everyone tied at rank 3 should appear, use DENSE_RANK() or RANK() <= 3."
        ],
        example: "Input rows: (A, 95), (B, 92), (C, 89), (D, 89)\nLIMIT 3 returns A, B, and C. Using DENSE_RANK() <= 3 returns A, B, C, and D.",
        sqlSnippet: `SELECT *
FROM students
ORDER BY marks DESC
LIMIT 3;`,
        timeComplexity: "O(n log n) without an index on marks; faster with descending index.",
        spaceComplexity: "Minimal top-N heap buffer in modern SQL planners.",
        edgeCases: [
            "Fewer than 3 rows exist in students -> returns all available rows cleanly.",
            "NULL marks ordering varies by dialect (NULLS LAST in PostgreSQL/Oracle vs first in some setups).",
            "Tied marks at the 3rd position."
        ],
        followUpQuestions: [
            "How would you return all students tied for the top 3 distinct mark values?",
            "What is the difference between ORDER BY ... LIMIT 3 and WHERE + HAVING?"
        ],
        role: "System Engineer",
        hiringTrack: "System Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["SQL", "DBMS"],
        difficulty: "Easy",
        questionType: "sql",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/infosys-interview-experience-campus-system-engineer/"
    },
    {
        questionId: "infy-normalization-2nf-3nf",
        companySlugs: ["infosys"],
        questionTitle: "Database Normalization and Difference Between 2NF and 3NF",
        questionText: "Explain database normalization and clearly distinguish Second Normal Form (2NF) from Third Normal Form (3NF) with an example.",
        shortAnswer: "Normalization reduces data redundancy and update/delete anomalies; 2NF removes partial dependencies on composite keys, while 3NF goes further to remove transitive dependencies among non-key attributes.",
        detailedExplanation: "Understanding functional dependencies makes 1NF -> 2NF -> 3NF intuitive. 1NF enforces atomic single values per cell. 2NF requires 1NF + every non-prime attribute must depend on the ENTIRE candidate key (relevant whenever primary key is composite). 3NF requires 2NF + no non-prime attribute determines another non-prime attribute.",
        solutionApproach: [
            "1NF: Atomic columns, no multi-valued lists or repeating column groups.",
            "2NF: In 1NF AND zero partial dependencies (no non-key column depends on only part of a composite key).",
            "3NF: In 2NF AND zero transitive dependencies (Key -> A -> B where A and B are non-key attributes).",
            "Walk through decomposing a concrete Student-Course-Instructor table."
        ],
        example: "Example:\nNot 2NF: Enrollments(student_id, course_id, student_name, grade) — student_name depends only on student_id, not (student_id, course_id). Split student_name into Students(student_id, student_name).\n2NF but not 3NF: Employees(emp_id, dept_id, dept_name) — emp_id -> dept_id -> dept_name (transitive). Split Departments(dept_id, dept_name).",
        followUpQuestions: [
            "What is BCNF and how does it differ from 3NF?",
            "When might a team intentionally denormalize a table?"
        ],
        role: "System Engineer",
        hiringTrack: "System Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["DBMS", "SQL"],
        difficulty: "Easy",
        questionType: "theoretical",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/infosys-interview-experience-campus-system-engineer/"
    },
    {
        questionId: "infy-sdlc",
        companySlugs: ["infosys"],
        questionTitle: "Explain SDLC, Agile vs Waterfall, Scrum Master & Sprint Planning",
        questionText: "Explain the Software Development Life Cycle (SDLC) phases, and discuss Agile vs Waterfall, Sprint Planning, and the role of a Scrum Master.",
        shortAnswer: "SDLC defines the structured stages of building software from requirement analysis and design through implementation, testing, deployment, and maintenance; Agile executes these iteratively in short sprints whereas Waterfall runs them sequentially.",
        detailedExplanation: "This question helps assess whether campus hires understand how software teams actually plan, build, verify, and ship releases in industry projects.",
        solutionApproach: [
            "Walk through the 7 SDLC phases: (1) Requirement Analysis, (2) Planning & Feasibility, (3) System Design/Architecture, (4) Development, (5) Testing & QA, (6) Deployment, (7) Maintenance.",
            "Waterfall vs Agile: Waterfall finishes one full phase before starting the next (suited for fixed requirements), while Agile ships working increments in 1–4 week sprints with continuous feedback.",
            "Sprint Planning: Team selects prioritized Product Backlog items to commit to the Sprint Goal and breaks them into tasks.",
            "Scrum Master: Facilitates Scrum ceremonies, removes team blockers/impediments, and coaches Agile practices rather than acting as a traditional top-down boss."
        ],
        example: "Real-world example: Using Agile 2-week sprints in a web project lets QA and stakeholders test working endpoints early rather than discovering mismatched requirements after 6 months.",
        followUpQuestions: [
            "Who is a Scrum Master and how do they differ from a Product Owner?",
            "What happens during Sprint Planning vs Sprint Retrospective?",
            "What is the key difference between Agile and Waterfall models?"
        ],
        role: "System Engineer",
        hiringTrack: "System Engineer",
        experienceLevel: "Fresher / New Graduate",
        interviewRound: "Technical Interview",
        topics: ["Projects", "HR and Behavioral"],
        difficulty: "Easy",
        questionType: "theoretical",
        provenanceType: "candidate_reported",
        provenanceLabel: "Candidate reported",
        sourceUrl: "https://www.geeksforgeeks.org/interview-experiences/infosys-interview-experience-for-system-engineer-2025/"
    }
]

/**
 * Idempotently seeds the 8 supported companies, verified web citation records, and initial question bank.
 * Preserves existing admin edits or user progress across server restarts.
 */
async function seedCompanyQuestions() {
    const now = new Date()

    const companyMap = new Map()
    for (const c of SEED_COMPANIES) {
        const doc = await companyModel.findOneAndUpdate(
            { slug: c.slug },
            { $setOnInsert: c },
            { upsert: true, returnDocument: "after" }
        )
        companyMap.set(c.slug, doc)
    }

    const sourceMap = new Map()
    for (const s of SEED_SOURCES) {
        const doc = await questionSourceModel.findOneAndUpdate(
            { sourceUrl: s.sourceUrl },
            {
                $setOnInsert: {
                    ...s,
                    accessedAt: now,
                    lastVerifiedAt: now,
                    extractionStatus: "seeded",
                    availabilityStatus: "verified"
                }
            },
            { upsert: true, returnDocument: "after" }
        )
        sourceMap.set(s.sourceUrl, doc)
    }

    for (const q of SEED_QUESTIONS) {
        const companyIds = q.companySlugs
            .map((slug) => companyMap.get(slug)?._id)
            .filter(Boolean)
        const sourceDoc = sourceMap.get(q.sourceUrl)
        const sourceIds = sourceDoc ? [sourceDoc._id] : []

        const { sourceUrl: _omit, ...questionPayload } = q
        await interviewQuestionModel.findOneAndUpdate(
            { questionId: q.questionId },
            {
                $setOnInsert: {
                    ...questionPayload,
                    normalizedTitle: q.questionTitle.toLowerCase().trim(),
                    companyIds,
                    sourceIds,
                    verificationStatus: "approved",
                    verifiedAt: now,
                    answerOrigin: "Skill Match AI educational explanation"
                }
            },
            { upsert: true, returnDocument: "after" }
        )
    }
}

module.exports = {
    SEED_COMPANIES,
    SEED_SOURCES,
    SEED_QUESTIONS,
    seedCompanyQuestions
}
