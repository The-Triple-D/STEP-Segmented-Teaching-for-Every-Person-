const STORAGE_KEY = 'step_student_state_v2';
const PREFS_KEY = 'step_display_prefs_v1';

export const COURSES = [
  {
    id: 'psych-101',
    title: 'Intro to Psychology',
    instructor: 'Dr. Chen',
    weekGoalText: 'Pick a module to explore cognitive psychology at your own pace.',
    modules: [
      {
        id: 'psych-m1',
        number: 1,
        title: 'Module 1: Foundations of Memory',
        segments: [
          {
            id: 'psych-1',
            number: 1,
            title: 'Welcome & Course Overview',
            durationMin: 2,
            keyPoints: [
              'Memory works as a three-stage active process: encoding, storage, and retrieval.',
              'Micro-lessons focus on one core concept (~250 words) at a time.',
              'Switch freely between Read, Listen, and Visual formats whenever needed.'
            ],
            flashcards: [
              'What are the three stages of memory? → Encoding, storage, and retrieval.',
              'Why are segments kept around 250 words? → To prevent cognitive overload during study.'
            ],
            read: [
              'Welcome to Intro to Psychology. In this module, we explore how the human mind takes in everyday experiences, filters what matters, and stores information for later recall. Rather than treating memory like a single video recorder, cognitive psychologists study it as an active three-stage process: encoding, storage, and retrieval.',
              'Each micro-lesson in this course is broken into focused segments of around 250 words so you can absorb one core concept at a time without overload. You can switch between reading, listening with live captions, or viewing structured concept maps at any point.'
            ],
            visual: {
              nodes: [
                { step: '1. Encoding', detail: 'Transforming sensory input into a mental representation.' },
                { step: '2. Storage', detail: 'Maintaining encoded information over time.' },
                { step: '3. Retrieval', detail: 'Accessing stored memories when needed.' }
              ],
              altText: 'Flow diagram showing memory progressing from Encoding to Storage to Retrieval.'
            },
            checkin: {
              question: 'How do cognitive psychologists describe human memory?',
              options: [
                'A passive video recording of every event',
                'An active three-stage process of encoding, storage, and retrieval',
                'A single permanent storage vault with no filtering'
              ],
              answerIndex: 1,
              explanation: 'Correct — memory actively encodes, stores, and retrieves information rather than recording passively.'
            }
          },
          {
            id: 'psych-2',
            number: 2,
            title: 'Sensory Registers & Attention',
            durationMin: 3,
            keyPoints: [
              'Sensory memory holds raw sights (iconic) and sounds (echoic) for a fraction of a second to a few seconds.',
              'Selective attention acts as the gateway from sensory memory into working memory.'
            ],
            flashcards: [
              'How long does iconic (visual) sensory memory last? → Less than half a second.',
              'What moves information out of sensory memory? → Selective attention.'
            ],
            read: [
              'Every second, your eyes, ears, and skin capture far more detail than your conscious mind can process. Sensory memory acts as a brief holding buffer: iconic memory retains visual snapshots for under half a second, while echoic memory holds auditory traces for three to four seconds.',
              'Selective attention acts as the filter that decides what enters awareness. Information you focus on moves forward into working memory, while unattended sensory impressions fade naturally.'
            ],
            checkin: {
              question: 'Which process transfers information from sensory registers into working memory?',
              options: [
                'Long-term consolidation',
                'Selective attention',
                'Procedural conditioning'
              ],
              answerIndex: 1,
              explanation: 'Right — selective attention filters incoming sensory data into conscious working memory.'
            }
          },
          {
            id: 'psych-3',
            number: 3,
            title: 'Working Memory & Chunking',
            durationMin: 3,
            keyPoints: [
              'Working memory actively manipulates a small amount of information for 15–30 seconds.',
              'Chunking groups individual items into meaningful units to expand effective capacity.'
            ],
            flashcards: [
              'What is chunking? → Grouping separate pieces of info into larger, meaningful units.'
            ],
            read: [
              'Working memory is your mental workspace—used when holding a phone number in mind or following multi-step instructions. Without rehearsal, items remain active for roughly 15 to 30 seconds and capacity is limited to around four to seven meaningful items.',
              'Chunking overcomes this bottleneck by grouping isolated bits into familiar patterns. Remembering "C-I-T-U-2-0-2-6" as two meaningful chunks ("CITU" and "2026") frees space for deeper reasoning.'
            ],
            checkin: {
              question: 'How does chunking help working memory?',
              options: [
                'It permanently eliminates the need for sleep',
                'It groups separate items into meaningful units to hold more information',
                'It turns visual memories into reflexes'
              ],
              answerIndex: 1,
              explanation: 'Exactly — chunking organizes separate elements into compact, meaningful units.'
            }
          },
          {
            id: 'psych-4',
            number: 4,
            title: 'Memory & Encoding — Part 2',
            durationMin: 4,
            keyPoints: [
              'Deep (semantic) encoding links new ideas to existing knowledge and meaning.',
              'Shallow encoding relies on surface features like font or sound alone.'
            ],
            flashcards: [
              'Which produces stronger recall: shallow or semantic encoding? → Semantic (meaning-based) encoding.'
            ],
            read: [
              'Not all encoding produces equally durable memories. Shallow processing focuses on surface traits—such as how a word looks or rhymes—which fades quickly. Deep, semantic encoding connects a new concept to its meaning, real-world examples, and what you already know.',
              'When you explain an idea in your own words or compare it to a familiar situation, you build multiple retrieval pathways that make recall far easier later.'
            ],
            checkin: {
              question: 'Which sequence correctly orders the three stages of memory?',
              options: [
                'Retrieval → Storage → Encoding',
                'Encoding → Storage → Retrieval',
                'Storage → Encoding → Retrieval',
                'Sensory → Retrieval → Storage'
              ],
              answerIndex: 1,
              explanation: 'Well done — information must be encoded first, stored second, and retrieved third.'
            }
          },
          {
            id: 'psych-5',
            number: 5,
            title: 'Long-Term Storage & Consolidation',
            durationMin: 2,
            keyPoints: [
              'Consolidation stabilizes fragile new memories into durable neural networks.',
              'Sleep and spaced rest periods play a key role in strengthening storage.'
            ],
            read: [
              'Long-term memory has virtually unlimited capacity, storing facts, personal experiences, and learned skills for years. However, newly encoded memories remain fragile until synaptic consolidation strengthens the connections between neurons.',
              'Taking breaks and getting adequate sleep after studying allows your brain to replay and stabilize newly learned material without interference.'
            ],
            checkin: {
              question: 'What is memory consolidation?',
              options: [
                'Forgetting irrelevant details during an exam',
                'The gradual stabilization of newly encoded memories into long-term storage',
                'Repeating a number out loud for five seconds'
              ],
              answerIndex: 1,
              explanation: 'Correct — consolidation stabilizes fragile memories for durable long-term storage.'
            }
          },
          {
            id: 'psych-6',
            number: 6,
            title: 'Retrieval Cues & Context Effects',
            durationMin: 2,
            keyPoints: [
              'Retrieval cues act as triggers that unlock stored memories.',
              'Context-dependent memory improves recall when study and recall environments match.'
            ],
            read: [
              'Often when a memory feels "lost," the information is still stored—it simply lacks the right retrieval cue. Smells, locations, keywords, and emotional states can all serve as cues that activate associated memories.',
              'Practicing active recall—testing yourself without looking at notes—trains your brain to locate stored concepts even with minimal cues.'
            ],
            checkin: {
              question: 'Why does self-quizzing improve exam performance?',
              options: [
                'It strengthens retrieval pathways for locating stored knowledge',
                'It bypasses encoding altogether',
                'It increases sensory register duration to ten minutes'
              ],
              answerIndex: 0,
              explanation: 'Right — practicing retrieval strengthens the pathways needed to access stored memories.'
            }
          },
          {
            id: 'psych-7',
            number: 7,
            title: 'Forgetting Curves & Interference',
            durationMin: 2,
            keyPoints: [
              'Ebbinghaus showed forgetting drops steeply at first, then levels off.',
              'Spaced repetition flattens the forgetting curve with minimal effort.'
            ],
            read: [
              'Hermann Ebbinghaus discovered that we lose the largest share of unreviewed material within the first 24 hours, after which the rate of forgetting slows down dramatically.',
              'Reviewing material across spaced intervals—rather than cramming in a single marathon session—resets the forgetting curve and builds lasting retention.'
            ],
            checkin: {
              question: 'What is the most effective way to flatten the Ebbinghaus forgetting curve?',
              options: [
                'Rereading notes once right before bed',
                'Reviewing material in spaced intervals over time',
                'Studying without taking any breaks for six hours'
              ],
              answerIndex: 1,
              explanation: 'Exactly — spaced reviews reinforce memory just before it fades.'
            }
          },
          {
            id: 'psych-8',
            number: 8,
            title: 'Module Wrap-Up & Synthesis',
            durationMin: 2,
            keyPoints: [
              'Attention gates encoding, deep meaning strengthens storage, and spaced recall unlocks retrieval.'
            ],
            read: [
              'Across this module, you traced how fleeting sensory impressions become lasting knowledge. Focusing attention, linking concepts to meaning, resting to allow consolidation, and practicing spaced retrieval work together as a calm, repeatable study system.',
              'When you are ready, complete the final check-in below to wrap up Module 1 and unlock Module 2.'
            ],
            checkin: {
              question: 'Which study habit combines semantic encoding and retrieval practice?',
              options: [
                'Highlighting every sentence in yellow',
                'Closing your notes and explaining the concept in your own words',
                'Listening to background music while skimming headings'
              ],
              answerIndex: 1,
              explanation: 'Great job — summarizing from memory exercises both deep meaning and active retrieval.'
            }
          }
        ]
      },
      {
        id: 'psych-m2',
        number: 2,
        title: 'Module 2: Cognitive Biases',
        segments: [
          {
            id: 'psych-m2-1',
            number: 1,
            title: 'Heuristics & Fast Thinking',
            durationMin: 3,
            keyPoints: [
              'Heuristics are mental shortcuts that save energy during everyday decisions.',
              'Predictable errors happen when shortcuts are applied outside their sweet spot.'
            ],
            read: [
              'The human brain makes thousands of judgments each day. Rather than calculating probabilities from scratch every time, we rely on heuristics—fast rules of thumb that usually work well with minimal mental effort.',
              'Cognitive biases occur when those helpful shortcuts systematically steer our judgment off course.'
            ],
            checkin: {
              question: 'What is a cognitive heuristic?',
              options: [
                'A mental shortcut used to make quick judgments efficiently',
                'A neurological disorder affecting vision',
                'A formal mathematical proof'
              ],
              answerIndex: 0,
              explanation: 'Correct — heuristics are fast mental rules of thumb.'
            }
          },
          {
            id: 'psych-m2-2',
            number: 2,
            title: 'Confirmation Bias in Everyday Decisions',
            durationMin: 2,
            keyPoints: [
              'Confirmation bias favors evidence that supports existing beliefs.',
              'Actively searching for disconfirming evidence balances judgment.'
            ],
            read: [
              'Once we form an initial hunch, we naturally notice facts that back it up and overlook evidence that challenges it. This tendency—confirmation bias—affects everything from troubleshooting code to evaluating news.',
              'A practical safeguard is asking, "What evidence would prove my current assumption wrong?"'
            ],
            checkin: {
              question: 'How does confirmation bias influence how we evaluate information?',
              options: [
                'It makes us seek out and favor evidence that confirms what we already believe',
                'It causes us to forget recent events immediately',
                'It forces us to weigh every perspective equally'
              ],
              answerIndex: 0,
              explanation: 'Right — confirmation bias selectively favors supporting evidence.'
            }
          },
          {
            id: 'psych-m2-3',
            number: 3,
            title: 'Availability & Representativeness Heuristics',
            durationMin: 3,
            keyPoints: [
              'The availability heuristic judges likelihood by how easily examples come to mind.',
              'Vivid or recent stories feel more common than base-rate statistics show.'
            ],
            read: [
              'If a dramatic event was just in the headlines, it feels far more probable than quieter, everyday risks. The availability heuristic mistakes ease of recall for statistical frequency.',
              'Checking actual base rates helps ground our intuition in reality.'
            ],
            checkin: {
              question: 'Why do people often overestimate rare but dramatic events?',
              options: [
                'Vivid examples are easier to recall, triggering the availability heuristic',
                'Rare events always happen more often than common ones',
                'Working memory holds infinite statistics'
              ],
              answerIndex: 0,
              explanation: 'Correct — vivid memories come to mind easily, inflating perceived likelihood.'
            }
          },
          {
            id: 'psych-m2-4',
            number: 4,
            title: 'Anchoring & Framing Effects',
            durationMin: 2,
            keyPoints: [
              'Anchoring happens when an initial number skews later estimates.',
              'Framing shows that identical facts feel different depending on wording.'
            ],
            read: [
              'When estimating an unfamiliar price or project timeline, the very first number we hear serves as an anchor—even when we know it is arbitrary. Similarly, describing a treatment as having a "90% survival rate" feels much safer than a "10% mortality rate," despite identical math.'
            ],
            checkin: {
              question: 'What is the framing effect?',
              options: [
                'Making different choices depending on how equivalent information is worded',
                'Remembering only the first item in a list',
                'Grouping numbers into chunks of four'
              ],
              answerIndex: 0,
              explanation: 'Exactly — framing alters decisions based on how the same facts are presented.'
            }
          },
          {
            id: 'psych-m2-5',
            number: 5,
            title: 'Hindsight & Overconfidence Biases',
            durationMin: 3,
            keyPoints: [
              'Hindsight bias makes past outcomes feel predictable after they happen ("I knew it all along").',
              'Overconfidence leads us to underestimate how long tasks will take.'
            ],
            read: [
              'Once we know how a story or exam ends, our memory subtly rewrites how uncertain we felt beforehand. Recording predictions before an outcome happens keeps hindsight bias in check.'
            ],
            checkin: {
              question: 'Which phrase best captures hindsight bias?',
              options: [
                '"I knew it all along"',
                '"I have never seen this before"',
                '"Let me check the base rate first"'
              ],
              answerIndex: 0,
              explanation: 'Right — hindsight bias makes outcomes seem obvious only after the fact.'
            }
          },
          {
            id: 'psych-m2-6',
            number: 6,
            title: 'Debiasing Strategies & Critical Reflection',
            durationMin: 2,
            keyPoints: [
              'Slowing down on high-stakes choices reduces heuristic errors.',
              'Checklists and outside perspectives counter blind spots.'
            ],
            read: [
              'We cannot turn off heuristics completely—nor would we want to, since they keep daily life effortless. Instead, recognizing high-stakes moments and pausing to check base rates or invite a second opinion leads to clearer, calmer decisions.'
            ],
            checkin: {
              question: 'When is it most helpful to pause and check for cognitive biases?',
              options: [
                'During high-stakes or irreversible decisions',
                'When choosing which sock to put on first',
                'Never, because heuristics are always 100% accurate'
              ],
              answerIndex: 0,
              explanation: 'Well done — pausing on high-stakes decisions prevents predictable shortcut errors.'
            }
          }
        ]
      },
      {
        id: 'psych-m3',
        number: 3,
        title: 'Module 3: Problem Solving',
        lockedUntilModuleId: 'psych-m2',
        segments: [
          {
            id: 'psych-m3-1',
            number: 1,
            title: 'Well-Defined vs. Ill-Defined Problems',
            durationMin: 3,
            keyPoints: [
              'Well-defined problems have clear starting states, rules, and goal criteria.',
              'Ill-defined problems require clarifying goals before searching for solutions.'
            ],
            read: [
              'Solving a Rubik’s cube is a well-defined problem: the rules and finished state are unambiguous. Designing a community project or writing an essay is ill-defined, because part of the work is deciding what a good outcome looks like.'
            ],
            checkin: {
              question: 'What distinguishes an ill-defined problem?',
              options: [
                'Its goal state and constraints are open-ended and need clarification',
                'It can always be solved in one step',
                'It has no possible solutions'
              ],
              answerIndex: 0,
              explanation: 'Correct — ill-defined problems require defining goals and constraints first.'
            }
          },
          {
            id: 'psych-m3-2',
            number: 2,
            title: 'Algorithms vs. Heuristic Search',
            durationMin: 3,
            keyPoints: [
              'Algorithms guarantee a correct solution if followed step by step.',
              'Means-ends analysis reduces the gap between current state and goal.'
            ],
            read: [
              'An algorithm systematically checks every valid step until the answer is guaranteed. When a problem space is huge, means-ends analysis breaks the journey into smaller subgoals.'
            ],
            checkin: {
              question: 'What is the main advantage of an algorithm?',
              options: [
                'It guarantees a correct solution when applied properly',
                'It never requires any steps',
                'It relies purely on guesswork'
              ],
              answerIndex: 0,
              explanation: 'Right — algorithms guarantee accuracy through systematic steps.'
            }
          },
          {
            id: 'psych-m3-3',
            number: 3,
            title: 'Functional Fixedness & Mental Set',
            durationMin: 3,
            keyPoints: [
              'Functional fixedness limits seeing new uses for familiar objects.',
              'Stepping away briefly helps break rigid mental sets.'
            ],
            read: [
              'Functional fixedness occurs when we only view an object in its traditional role—like overlooking a coin when we need a flathead screwdriver. Reframing the problem’s parts unlocks creative alternatives.'
            ],
            checkin: {
              question: 'What is functional fixedness?',
              options: [
                'Difficulty seeing novel uses for an object beyond its familiar function',
                'Memorizing a list in alphabetical order',
                'Solving math problems twice as fast'
              ],
              answerIndex: 0,
              explanation: 'Exactly — functional fixedness locks our thinking into conventional uses.'
            }
          },
          {
            id: 'psych-m3-4',
            number: 4,
            title: 'Analogical Reasoning & Insight',
            durationMin: 3,
            keyPoints: [
              'Analogical reasoning maps structure from a solved problem onto a new one.'
            ],
            read: [
              'Many breakthroughs happen when we notice that a new challenge shares the same underlying structure as a problem we already solved in another domain.'
            ],
            checkin: {
              question: 'How does analogical reasoning support problem solving?',
              options: [
                'By transferring the underlying solution structure from a familiar problem to a new one',
                'By ignoring past experience completely',
                'By memorizing surface details only'
              ],
              answerIndex: 0,
              explanation: 'Correct — analogies transfer structural patterns across domains.'
            }
          },
          {
            id: 'psych-m3-5',
            number: 5,
            title: 'Structured Problem-Solving Synthesis',
            durationMin: 2,
            keyPoints: [
              'Define the goal, break into subgoals, test solutions, and reflect.'
            ],
            read: [
              'Combining clear goal framing, subgoal decomposition, and fresh perspective turns complex challenges into manageable steps.'
            ],
            checkin: {
              question: 'What is a helpful first step when facing an overwhelming problem?',
              options: [
                'Clarify the goal state and break the problem into smaller subgoals',
                'Skip understanding the problem and guess randomly',
                'Assume only one rigid approach exists'
              ],
              answerIndex: 0,
              explanation: 'Well done — clarifying goals and subgoals makes complex problems approachable.'
            }
          }
        ]
      }
    ]
  },
  {
    id: 'ds-101',
    title: 'Data Structures',
    instructor: 'Prof. Reyes',
    weekGoalText: 'Build intuition for core data structures one focused segment at a time.',
    modules: [
      {
        id: 'ds-m1',
        number: 1,
        title: 'Module 1: Linear Data Structures',
        segments: [
          {
            id: 'ds-1',
            number: 1,
            title: 'Arrays & Contiguous Memory',
            durationMin: 3,
            keyPoints: [
              'Arrays store elements side-by-side in contiguous memory slots.',
              'Index lookup runs in O(1) constant time.'
            ],
            read: [
              'An array places items right next to each other in memory. Because every slot has the exact same byte size, the computer calculates any element’s address immediately using its index in O(1) time.',
              'The trade-off appears when inserting or deleting in the middle, which requires shifting neighboring elements.'
            ],
            checkin: {
              question: 'Why is accessing an array element by index O(1)?',
              options: [
                'Elements sit in contiguous memory so the address can be computed directly',
                'The computer searches from the start every time',
                'Arrays automatically sort themselves'
              ],
              answerIndex: 0,
              explanation: 'Correct — contiguous memory layout allows direct address calculation.'
            }
          },
          {
            id: 'ds-2',
            number: 2,
            title: 'Linked Lists & Pointer Traversal',
            durationMin: 3,
            keyPoints: [
              'Linked list nodes store data plus a reference to the next node.',
              'Insertions at known positions avoid shifting entire blocks of memory.'
            ],
            read: [
              'Unlike arrays, a linked list scatters nodes across memory and connects them with pointers. Adding or removing a node only updates neighboring references, though finding an item requires walking node by node in O(n) time.'
            ],
            checkin: {
              question: 'How does a singly linked list locate the 5th element?',
              options: [
                'By following next pointers sequentially starting from the head node',
                'By jumping straight to memory offset 5',
                'Using a binary search tree'
              ],
              answerIndex: 0,
              explanation: 'Right — linked lists traverse node-by-node from the head.'
            }
          },
          {
            id: 'ds-3',
            number: 3,
            title: 'Queues (FIFO) & Scheduling',
            durationMin: 2,
            keyPoints: [
              'Queues follow First-In, First-Out (FIFO) ordering.',
              'Enqueue adds to the rear; dequeue removes from the front.'
            ],
            read: [
              'A queue models a fair waiting line: the first task added is the first task served. Operating systems, print spoolers, and breadth-first search rely on FIFO queues to process items in arrival order.'
            ],
            checkin: {
              question: 'Which ordering rule does a Queue enforce?',
              options: [
                'First-In, First-Out (FIFO)',
                'Last-In, First-Out (LIFO)',
                'Random selection'
              ],
              answerIndex: 0,
              explanation: 'Exactly — queues process elements in First-In, First-Out order.'
            }
          },
          {
            id: 'ds-4',
            number: 4,
            title: 'Stacks (LIFO) in Practice',
            durationMin: 2,
            keyPoints: [
              'Stacks follow Last-In, First-Out (LIFO) ordering.',
              'Push adds to the top; pop removes from the top.'
            ],
            read: [
              'Think of a stack of plates: you place a new plate on top (push) and take the topmost plate off first (pop). Browser back-history, undo buttons, and function call stacks all rely on LIFO behavior.'
            ],
            checkin: {
              question: 'Which real-world feature is typically powered by a Stack?',
              options: [
                'An editor’s Undo history',
                'A supermarket checkout line',
                'A round-robin printer queue'
              ],
              answerIndex: 0,
              explanation: 'Well done — Undo reverses your most recent action first (LIFO).'
            }
          }
        ]
      },
      {
        id: 'ds-m2',
        number: 2,
        title: 'Module 2: Trees & Recursion',
        segments: [
          {
            id: 'ds-m2-1',
            number: 1,
            title: 'Recursion & the Call Stack',
            durationMin: 3,
            keyPoints: [
              'Every recursive function needs a base case and a smaller subproblem.'
            ],
            read: [
              'Recursion solves a problem by calling the same function on a smaller input until reaching a clear stopping condition called the base case.'
            ],
            checkin: {
              question: 'What prevents a recursive function from running forever?',
              options: [
                'A well-defined base case',
                'An infinite while loop',
                'Removing all parameters'
              ],
              answerIndex: 0,
              explanation: 'Correct — the base case stops further recursive calls.'
            }
          },
          {
            id: 'ds-m2-2',
            number: 2,
            title: 'Binary Trees & Node Structure',
            durationMin: 3,
            keyPoints: [
              'Each node in a binary tree has at most two children: left and right.'
            ],
            read: [
              'Trees represent hierarchical data starting from a single root node. In a binary tree, every node links to at most a left child and a right child.'
            ],
            checkin: {
              question: 'At most how many children can a node have in a binary tree?',
              options: ['Two', 'One', 'Ten'],
              answerIndex: 0,
              explanation: 'Right — binary tree nodes have at most two children.'
            }
          },
          {
            id: 'ds-m2-3',
            number: 3,
            title: 'Binary Search Trees (BST)',
            durationMin: 3,
            keyPoints: [
              'Left subtree values are smaller; right subtree values are larger.'
            ],
            read: [
              'A Binary Search Tree orders keys so every left descendant is smaller than its parent and every right descendant is larger, cutting search space in half at each step when balanced.'
            ],
            checkin: {
              question: 'Where do values smaller than the root go in a Binary Search Tree?',
              options: ['In the left subtree', 'In the right subtree', 'At the very bottom only'],
              answerIndex: 0,
              explanation: 'Correct — smaller keys belong in the left subtree.'
            }
          },
          {
            id: 'ds-m2-4',
            number: 4,
            title: 'Tree Traversal Strategies',
            durationMin: 3,
            keyPoints: [
              'In-order traversal on a BST visits keys in sorted ascending order.'
            ],
            read: [
              'Depth-first traversals visit nodes in pre-order, in-order, or post-order. Walking a Binary Search Tree in-order (Left, Root, Right) naturally produces elements in sorted order.'
            ],
            checkin: {
              question: 'Which traversal visits a Binary Search Tree in sorted ascending order?',
              options: ['In-order (Left, Root, Right)', 'Post-order', 'Random walk'],
              answerIndex: 0,
              explanation: 'Well done — in-order traversal visits BST keys from smallest to largest.'
            }
          }
        ]
      }
    ]
  }
];

const DEFAULT_STATE = {
  completedSegmentIds: [],
  streakDays: 0,
  effortPoints: 0,
  weeklyActivity: [false, false, false, false, false, false, false],
  resume: null
};

const DEFAULT_PREFS = {
  lowStim: false,
  textScale: 1,
  highContrast: false,
  preferredFormat: 'Read'
};

function getUserStateKey() {
  try {
    const rawUser =
      sessionStorage.getItem('step_session') ||
      localStorage.getItem('step_session') ||
      localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      const uid = parsed.id || parsed.userId || parsed.email;
      if (uid) return `${STORAGE_KEY}_${uid}`;
    }
  } catch (e) {
    return `${STORAGE_KEY}_guest`;
  }
  return `${STORAGE_KEY}_guest`;
}

export function getAllCourseSegments(course) {
  if (!course || !Array.isArray(course.modules)) return [];
  return course.modules.flatMap((mod) => mod.segments || []);
}

function getValidCompletedIds(ids) {
  if (!Array.isArray(ids)) return [];
  const validSet = new Set(
    COURSES.flatMap((course) => getAllCourseSegments(course).map((seg) => seg.id))
  );
  return ids.filter((id) => validSet.has(id));
}

export function getStudentFirstName() {
  try {
    const rawUser =
      sessionStorage.getItem('step_session') ||
      localStorage.getItem('step_session') ||
      localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      const name = parsed.firstName || parsed.fullName || parsed.name || '';
      if (name.trim()) {
        return name.trim().split(/\s+/)[0];
      }
    }
  } catch (e) {
    return 'Student';
  }
  return 'Student';
}

export function getStudentState() {
  const key = getUserStateKey();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(DEFAULT_STATE));
      return { ...DEFAULT_STATE };
    }
    const parsed = { ...DEFAULT_STATE, ...JSON.parse(raw) };
    const cleanCompleted = getValidCompletedIds(parsed.completedSegmentIds);

    if (cleanCompleted.length !== parsed.completedSegmentIds.length) {
      const cleanedState = {
        ...parsed,
        completedSegmentIds: cleanCompleted,
        effortPoints: cleanCompleted.length * 10
      };
      localStorage.setItem(key, JSON.stringify(cleanedState));
      return cleanedState;
    }

    return parsed;
  } catch (e) {
    return { ...DEFAULT_STATE };
  }
}

export function saveStudentState(nextState) {
  const key = getUserStateKey();
  try {
    localStorage.setItem(key, JSON.stringify(nextState));
  } catch (e) {
    return nextState;
  }
  return nextState;
}

export function findCourseAndSegment(segmentId) {
  for (const course of COURSES) {
    for (const module of course.modules) {
      const index = module.segments.findIndex((seg) => seg.id === segmentId);
      if (index !== -1) {
        return {
          course,
          module,
          segment: module.segments[index],
          segmentIndex: index
        };
      }
    }
  }
  const fallbackCourse = COURSES[0];
  const fallbackModule = fallbackCourse.modules[0];
  return {
    course: fallbackCourse,
    module: fallbackModule,
    segment: fallbackModule.segments[0],
    segmentIndex: 0
  };
}

export function getModuleProgress(module, completedIds) {
  const segments = module.segments || [];
  const completedCount = segments.filter((s) => completedIds.includes(s.id)).length;
  const totalCount = segments.length;
  const totalMin = segments.reduce((sum, s) => sum + (s.durationMin || 0), 0);
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextSegment =
    segments.find((s) => !completedIds.includes(s.id)) || segments[segments.length - 1];
  return { completedCount, totalCount, totalMin, percent, nextSegment };
}

export function getCourseProgress(course, completedIds) {
  const allSegments = getAllCourseSegments(course);
  const completedCount = allSegments.filter((s) => completedIds.includes(s.id)).length;
  const totalCount = allSegments.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextSegment =
    allSegments.find((s) => !completedIds.includes(s.id)) ||
    allSegments[allSegments.length - 1];
  return { completedCount, totalCount, percent, nextSegment };
}

export function saveResumePosition(courseId, segmentId, scrollPercent = 0) {
  const current = getStudentState();
  const { module } = findCourseAndSegment(segmentId);
  const updated = {
    ...current,
    resume: {
      courseId,
      moduleId: module.id,
      segmentId,
      scrollPercent
    }
  };
  return saveStudentState(updated);
}

export function completeSegment(segmentId) {
  const current = getStudentState();
  const { course, module, segmentIndex } = findCourseAndSegment(segmentId);
  const alreadyDone = current.completedSegmentIds.includes(segmentId);
  const nextCompleted = alreadyDone
    ? current.completedSegmentIds
    : [...current.completedSegmentIds, segmentId];

  const nextInModule = module.segments[segmentIndex + 1];
  let nextModule = module;
  let nextSegment = nextInModule;

  if (!nextSegment) {
    const modIdx = course.modules.findIndex((m) => m.id === module.id);
    const followingModule = course.modules[modIdx + 1];
    if (followingModule && followingModule.segments.length > 0) {
      nextModule = followingModule;
      nextSegment = followingModule.segments[0];
    } else {
      nextSegment = module.segments[segmentIndex];
    }
  }

  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const nextWeekly = [...current.weeklyActivity];
  nextWeekly[todayIndex] = true;

  const updated = {
    ...current,
    completedSegmentIds: nextCompleted,
    streakDays: current.streakDays === 0 ? 1 : current.streakDays,
    effortPoints: alreadyDone ? current.effortPoints : current.effortPoints + 10,
    weeklyActivity: nextWeekly,
    resume: {
      courseId: course.id,
      moduleId: nextModule.id,
      segmentId: nextSegment.id,
      scrollPercent: 0
    }
  };
  return saveStudentState(updated);
}

export function applyDisplayPrefsToDom(prefs) {
  const root = document.documentElement;
  root.style.setProperty('--text-scale', String(prefs.textScale || 1));
  if (prefs.lowStim) {
    root.setAttribute('data-low-stimulation', 'true');
  } else {
    root.removeAttribute('data-low-stimulation');
  }
  if (prefs.highContrast) {
    root.setAttribute('data-contrast', 'high');
  } else {
    root.removeAttribute('data-contrast');
  }
}

export function getDisplayPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const prefs = raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
    applyDisplayPrefsToDom(prefs);
    return prefs;
  } catch (e) {
    applyDisplayPrefsToDom(DEFAULT_PREFS);
    return { ...DEFAULT_PREFS };
  }
}

export function updateDisplayPrefs(patch) {
  const current = getDisplayPrefs();
  const next = { ...current, ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch (e) {
    applyDisplayPrefsToDom(next);
    return next;
  }
  applyDisplayPrefsToDom(next);
  return next;
}

export function computeBadges(state) {
  const validCompleted = getValidCompletedIds(state.completedSegmentIds);
  const totalCompleted = validCompleted.length;
  const anyCourseFinished = COURSES.some((c) => {
    const segs = getAllCourseSegments(c);
    return segs.length > 0 && segs.every((s) => validCompleted.includes(s.id));
  });

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Completed your first micro-lesson segment.',
      unlocked: totalCompleted >= 1
    },
    {
      id: 'three-day-rhythm',
      title: '3-Day Rhythm',
      description: 'Checked in across 3 steady study days.',
      unlocked: state.streakDays >= 3
    },
    {
      id: 'five-segment-focus',
      title: '5-Segment Focus',
      description: 'Completed 5 focused segments at your own pace.',
      unlocked: totalCompleted >= 5
    },
    {
      id: 'course-finisher',
      title: 'Course Finisher',
      description: 'Reached 100% completion on a full course.',
      unlocked: anyCourseFinished
    }
  ];
}