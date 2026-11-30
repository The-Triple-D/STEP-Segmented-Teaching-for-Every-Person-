const INSTRUCTOR_STORAGE_KEY = 'step_instructor_state_v2';

const INITIAL_INSTRUCTOR_COURSES = [
  {
    id: 'psych-101',
    title: 'Intro to Psychology',
    instructor: 'Dr. Chen',
    studentCount: 34,
    avgCompletion: 67,
    modules: [
      {
        id: 'psych-m1',
        number: 1,
        title: 'Module 1: Foundations of Memory',
        status: 'published',
        sourceName: 'lecture_01_memory_foundations.mp4',
        segments: [
          {
            id: 'inst-psych-1',
            number: 1,
            title: 'Welcome & Course Overview',
            text: 'Welcome to Intro to Psychology. In this module, we explore how the human mind takes in everyday experiences, filters what matters, and stores information for later recall. Rather than treating memory like a single video recorder, cognitive psychologists study it as an active three-stage process: encoding, storage, and retrieval.',
            visualAltText: 'Flow diagram showing Encoding leading into Storage and Retrieval.',
            hasCaptions: true,
            completionRate: 100,
            studentsCompleted: 34,
            checkin: {
              prompt: 'How do cognitive psychologists describe human memory?',
              options: [
                'A passive video recording of every event',
                'An active three-stage process of encoding, storage, and retrieval',
                'A single permanent storage vault',
                'An automatic reflex'
              ],
              correctIndex: 1,
              feedbackRight: 'Correct! Memory actively encodes, stores, and retrieves information.',
              feedbackWrong: 'Not quite — memory works through three active stages.'
            }
          },
          {
            id: 'inst-psych-2',
            number: 2,
            title: 'Sensory Registers & Attention',
            text: 'Every second, your eyes, ears, and skin capture far more detail than your conscious mind can process. Sensory memory acts as a brief holding buffer: iconic memory retains visual snapshots for under half a second, while echoic memory holds auditory traces for three to four seconds. Selective attention acts as the gateway into working memory.',
            visualAltText: 'Diagram comparing iconic (0.5s) and echoic (3–4s) sensory registers.',
            hasCaptions: true,
            completionRate: 85,
            studentsCompleted: 29,
            checkin: {
              prompt: 'Which process transfers information from sensory registers into working memory?',
              options: [
                'Long-term consolidation',
                'Selective attention',
                'Procedural conditioning',
                'Spaced repetition'
              ],
              correctIndex: 1,
              feedbackRight: 'Right! Selective attention gates what enters working memory.',
              feedbackWrong: 'Review how attention filters incoming sensory impressions.'
            }
          },
          {
            id: 'inst-psych-3',
            number: 3,
            title: 'Working Memory & Chunking',
            text: 'Working memory is your mental workspace—used when holding a phone number in mind or following multi-step instructions. Without rehearsal, items remain active for roughly 15 to 30 seconds and capacity is limited to around four to seven meaningful items. Chunking groups isolated bits into familiar patterns.',
            visualAltText: 'Visual example grouping 8 digits into 2 meaningful chunks.',
            hasCaptions: true,
            completionRate: 40,
            studentsCompleted: 14,
            checkin: {
              prompt: 'How does chunking help working memory?',
              options: [
                'It eliminates the need for sleep',
                'It groups separate items into meaningful units',
                'It turns visual memories into reflexes',
                'It erases distractions'
              ],
              correctIndex: 1,
              feedbackRight: 'Exactly — chunking organizes separate elements into compact units.',
              feedbackWrong: 'Think about how grouping digits makes them easier to hold in mind.'
            }
          },
          {
            id: 'inst-psych-4',
            number: 4,
            title: 'Long-Term Storage & Retrieval',
            text: 'Long-term memory has virtually unlimited capacity, storing facts, personal experiences, and learned skills for years. Deep semantic encoding links new ideas to existing knowledge, while spaced active recall flattens the forgetting curve with minimal study stress.',
            visualAltText: 'Graph comparing rapid forgetting vs. spaced active recall.',
            hasCaptions: true,
            completionRate: 35,
            studentsCompleted: 12,
            checkin: {
              prompt: 'What flattens the Ebbinghaus forgetting curve most effectively?',
              options: [
                'Rereading notes once before bed',
                'Reviewing material in spaced intervals',
                'Cramming for six hours straight',
                'Highlighting every line'
              ],
              correctIndex: 1,
              feedbackRight: 'Well done — spaced reviews reinforce recall right before fading.',
              feedbackWrong: 'Consider how spacing study sessions affects retention over days.'
            }
          }
        ]
      },
      {
        id: 'psych-m2',
        number: 2,
        title: 'Module 2: Cognitive Biases',
        status: 'published',
        sourceName: 'lecture_02_cognitive_biases.pdf',
        segments: [
          {
            id: 'inst-psych-m2-1',
            number: 1,
            title: 'Heuristics & Fast Thinking',
            text: 'The human brain makes thousands of judgments each day. Rather than calculating probabilities from scratch every time, we rely on heuristics—fast rules of thumb that usually work well with minimal mental effort.',
            visualAltText: 'Comparison diagram of fast heuristic shortcuts vs. deliberate analysis.',
            hasCaptions: true,
            completionRate: 92,
            studentsCompleted: 31,
            checkin: {
              prompt: 'What is a cognitive heuristic?',
              options: [
                'A mental shortcut used to make quick judgments efficiently',
                'A neurological disorder affecting vision',
                'A formal mathematical proof',
                'A long-term memory vault'
              ],
              correctIndex: 0,
              feedbackRight: 'Correct — heuristics are fast mental rules of thumb.',
              feedbackWrong: 'Review how heuristics save cognitive energy.'
            }
          },
          {
            id: 'inst-psych-m2-2',
            number: 2,
            title: 'Confirmation & Availability Biases',
            text: 'Confirmation bias leads us to favor evidence that supports existing beliefs, while the availability heuristic judges likelihood by how easily vivid examples come to mind. Checking base rates counters both blind spots.',
            visualAltText: 'Concept map contrasting confirmation bias and availability heuristic.',
            hasCaptions: true,
            completionRate: 78,
            studentsCompleted: 27,
            checkin: {
              prompt: 'Why do people often overestimate rare but dramatic events?',
              options: [
                'Vivid examples are easier to recall, triggering the availability heuristic',
                'Rare events happen more often than common ones',
                'Working memory stores infinite statistics',
                'Base rates are always inaccurate'
              ],
              correctIndex: 0,
              feedbackRight: 'Right — vivid memories come to mind easily, inflating perceived likelihood.',
              feedbackWrong: 'Think about how ease of recall affects probability estimates.'
            }
          }
        ]
      },
      {
        id: 'psych-m3',
        number: 3,
        title: 'Module 3: Memory & Encoding Deep Dive',
        status: 'needs-review',
        sourceName: 'lecture_03_encoding_deep_dive.mp4',
        segments: [
          {
            id: 'inst-psych-m3-1',
            number: 1,
            title: 'Intro to Encoding Pathways',
            text: 'Encoding is the first essential step in creating a new memory. It allows a perceived item of interest to be converted into a construct that can be stored within the brain and recalled later from short-term or long-term memory.',
            visualAltText: 'Diagram illustrating sensory input entering visual, acoustic, and semantic pathways.',
            hasCaptions: true,
            completionRate: 0,
            studentsCompleted: 0,
            checkin: {
              prompt: 'What is the primary role of encoding in human memory?',
              options: [
                'Converting perceived experiences into a storable mental representation',
                'Deleting unused long-term memories during sleep',
                'Measuring reaction time to visual stimuli',
                'Blocking all incoming sensory signals'
              ],
              correctIndex: 0,
              feedbackRight: 'Correct — encoding transforms sensory input into a storable format.',
              feedbackWrong: 'Review the first stage of the three-stage memory model.'
            }
          },
          {
            id: 'inst-psych-m3-2',
            number: 2,
            title: 'Visual & Acoustic Processing',
            text: 'Visual encoding processes images and spatial relationships, while acoustic encoding registers sounds, words, and rhythms. Both forms rely on surface characteristics and typically produce shorter-lived retention unless paired with deeper meaning.',
            visualAltText: 'Side-by-side cards showing visual imagery vs. acoustic sound loops.',
            hasCaptions: true,
            completionRate: 0,
            studentsCompleted: 0,
            checkin: {
              prompt: 'Which type of encoding focuses on how words sound or rhyme?',
              options: [
                'Acoustic encoding',
                'Semantic encoding',
                'Procedural encoding',
                'Episodic retrieval'
              ],
              correctIndex: 0,
              feedbackRight: 'Right — acoustic encoding processes auditory features like sound and rhyme.',
              feedbackWrong: 'Think about the sensory modality linked to sound.'
            }
          },
          {
            id: 'inst-psych-m3-3',
            number: 3,
            title: 'Semantic Encoding & Elaboration',
            text: 'Semantic encoding processes the meaning of words, concepts, and ideas, connecting them to knowledge you already hold. Elaborative rehearsal—explaining a concept in your own words or linking it to real examples—builds durable retrieval paths.',
            visualAltText: 'Network diagram showing a new concept linking to prior knowledge nodes.',
            hasCaptions: true,
            completionRate: 0,
            studentsCompleted: 0,
            checkin: {
              prompt: '',
              options: ['', '', '', ''],
              correctIndex: 0,
              feedbackRight: '',
              feedbackWrong: ''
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
    studentCount: 41,
    avgCompletion: 74,
    modules: [
      {
        id: 'ds-m1',
        number: 1,
        title: 'Module 1: Linear Data Structures',
        status: 'published',
        sourceName: 'lecture_01_arrays_lists.pdf',
        segments: [
          {
            id: 'inst-ds-1',
            number: 1,
            title: 'Arrays & Contiguous Memory',
            text: 'An array places items side-by-side in contiguous memory slots. Because every slot has the exact same byte size, the computer calculates any element address immediately using its index in O(1) constant time.',
            visualAltText: 'Memory block diagram showing contiguous array indices 0 to 4.',
            hasCaptions: true,
            completionRate: 100,
            studentsCompleted: 41,
            checkin: {
              prompt: 'Why is accessing an array element by index O(1)?',
              options: [
                'Elements sit in contiguous memory so addresses compute directly',
                'Arrays sort themselves automatically',
                'The CPU checks every slot sequentially',
                'Arrays use hash tables internally'
              ],
              correctIndex: 0,
              feedbackRight: 'Correct — contiguous layout enables direct offset math.',
              feedbackWrong: 'Think about how elements are laid out in memory.'
            }
          },
          {
            id: 'inst-ds-2',
            number: 2,
            title: 'Linked Lists & Pointer Traversal',
            text: 'Unlike arrays, a linked list scatters nodes across memory and connects them with next pointers. Inserting at a known node avoids shifting blocks of memory, while lookup traverses sequentially in O(n) time.',
            visualAltText: 'Node-and-pointer diagram linking head to tail.',
            hasCaptions: true,
            completionRate: 83,
            studentsCompleted: 34,
            checkin: {
              prompt: 'How does a singly linked list locate the 5th element?',
              options: [
                'By following next pointers sequentially from the head',
                'By jumping directly to memory offset 5',
                'Using binary search',
                'By reversing the list'
              ],
              correctIndex: 0,
              feedbackRight: 'Right — traversal starts at the head and follows next pointers.',
              feedbackWrong: 'Linked list nodes are not stored in contiguous slots.'
            }
          }
        ]
      },
      {
        id: 'ds-m2',
        number: 2,
        title: 'Module 2: Trees & Recursion',
        status: 'draft',
        sourceName: 'lecture_02_trees_recursion.pdf',
        segments: [
          {
            id: 'inst-ds-m2-1',
            number: 1,
            title: 'Recursion & Base Cases',
            text: 'Recursion solves a problem by calling the same function on a smaller input until reaching a clear stopping condition called the base case. Without a reachable base case, the call stack overflows.',
            visualAltText: 'Call stack diagram showing recursive calls unwinding at base case.',
            hasCaptions: true,
            completionRate: 0,
            studentsCompleted: 0,
            checkin: {
              prompt: 'What prevents a recursive function from running forever?',
              options: [
                'A well-defined base case',
                'An infinite while loop',
                'Removing all parameters',
                'Using global variables'
              ],
              correctIndex: 0,
              feedbackRight: 'Correct — the base case stops further recursive calls.',
              feedbackWrong: 'Review what stops a recursive call chain.'
            }
          }
        ]
      }
    ]
  }
];

export function countWords(text) {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

export function estimateMinutes(words) {
  return Math.max(1, Math.round(words / 130));
}

export function evaluateSegmentChecklist(segment) {
  const captionsPresent = Boolean(segment?.hasCaptions);
  const altTextAdded = Boolean(segment?.visualAltText?.trim());
  const questionAdded =
    Boolean(segment?.checkin?.prompt?.trim()) &&
    Array.isArray(segment?.checkin?.options) &&
    segment.checkin.options.filter((opt) => opt && opt.trim()).length >= 2;

  return {
    captionsPresent,
    altTextAdded,
    questionAdded,
    allPassed: captionsPresent && altTextAdded && questionAdded
  };
}

export function getInstructorCourses() {
  try {
    const raw = localStorage.getItem(INSTRUCTOR_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(INITIAL_INSTRUCTOR_COURSES));
      return INITIAL_INSTRUCTOR_COURSES;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_INSTRUCTOR_COURSES;
  }
}

export function saveInstructorCourses(courses) {
  try {
    localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(courses));
  } catch (e) {
    return courses;
  }
  return courses;
}

export function findCourseAndModule(courseId, moduleId) {
  const courses = getInstructorCourses();
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const module =
    course.modules.find((m) => m.id === moduleId) || course.modules[0];
  return { course, module };
}

export function createChunkedModuleFromUpload(
  courseId,
  fileName,
  customTitle = '',
  options = {}
) {
  const {
    targetLength = 250,
    breakPoints = 'sentence',
    autoGenerateQuestions = true
  } = options;

  const courses = getInstructorCourses();
  let createdModuleId = null;

  const blankCheckin = {
    prompt: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    feedbackRight: '',
    feedbackWrong: ''
  };

  const nextCourses = courses.map((course) => {
    if (course.id !== courseId) return course;

    const nextNum = course.modules.length + 1;
    const cleanBase =
      customTitle.trim() ||
      fileName
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

    const newModuleId = `${course.id}-m${nextNum}-${Date.now().toString().slice(-3)}`;
    createdModuleId = newModuleId;

    const boundaryPhrase =
      breakPoints === 'sentence'
        ? 'natural sentence boundaries'
        : breakPoints === 'paragraph'
        ? 'paragraph breaks'
        : 'topic transitions';

    const generatedSegments = [
      {
        id: `${newModuleId}-s1`,
        number: 1,
        title: 'Introduction & Core Concepts',
        text: `Welcome to ${cleanBase}. In this opening segment, we frame the central problem and introduce the foundational vocabulary you will use throughout the lecture. Each micro-lesson is segmented at ${boundaryPhrase} around ${targetLength} words so you can absorb one concept clearly before moving forward.`,
        visualAltText: `Concept overview diagram introducing ${cleanBase}.`,
        hasCaptions: true,
        completionRate: 0,
        studentsCompleted: 0,
        checkin: autoGenerateQuestions
          ? {
              prompt: `What is the primary goal of this opening segment in ${cleanBase}?`,
              options: [
                'Introduce core vocabulary and frame the central concept',
                'Memorize every historical date without context',
                'Skip directly to final exam grading',
                'Review unrelated course policies'
              ],
              correctIndex: 0,
              feedbackRight: 'Correct — framing core terms first sets up deeper understanding.',
              feedbackWrong: 'Review how the opening segment introduces the module topic.'
            }
          : { ...blankCheckin }
      },
      {
        id: `${newModuleId}-s2`,
        number: 2,
        title: 'Key Mechanisms & Examples',
        text: `Building on the core definitions, this segment walks through how the mechanism operates step by step in realistic scenarios. By comparing a standard case against an edge case, you can spot the underlying pattern rather than relying on rote memorization.`,
        visualAltText: `Step-by-step workflow comparing standard and edge cases for ${cleanBase}.`,
        hasCaptions: true,
        completionRate: 0,
        studentsCompleted: 0,
        checkin: autoGenerateQuestions
          ? {
              prompt: 'Why is comparing standard cases with edge cases helpful during study?',
              options: [
                'It highlights the underlying structural pattern rather than surface memorization',
                'It eliminates the need to practice recall',
                'It shortens sensory memory duration',
                'It avoids testing understanding'
              ],
              correctIndex: 0,
              feedbackRight: 'Right — contrasting examples clarifies how the mechanism behaves.',
              feedbackWrong: 'Think about how contrasting cases builds deeper intuition.'
            }
          : { ...blankCheckin }
      },
      {
        id: `${newModuleId}-s3`,
        number: 3,
        title: 'Common Pitfalls & Practical Application',
        text: `In this final segment of ${cleanBase}, we examine common misconceptions and apply the framework to a practical problem. Pausing to test your understanding with the check-in question below reinforces retrieval pathways before you finish the module.`,
        visualAltText: `Summary checklist highlighting key takeaways and pitfalls in ${cleanBase}.`,
        hasCaptions: true,
        completionRate: 0,
        studentsCompleted: 0,
        checkin: { ...blankCheckin }
      }
    ];

    const newModule = {
      id: newModuleId,
      number: nextNum,
      title: `Module ${nextNum}: ${cleanBase}`,
      status: 'needs-review',
      sourceName: fileName,
      segments: generatedSegments
    };

    return {
      ...course,
      modules: [...course.modules, newModule]
    };
  });

  saveInstructorCourses(nextCourses);
  return { courses: nextCourses, createdModuleId };
}

export function updateModuleSegments(courseId, moduleId, nextSegments, nextStatus) {
  const courses = getInstructorCourses();
  const nextCourses = courses.map((course) => {
    if (course.id !== courseId) return course;
    return {
      ...course,
      modules: course.modules.map((mod) => {
        if (mod.id !== moduleId) return mod;
        return {
          ...mod,
          segments: nextSegments,
          status: nextStatus || mod.status
        };
      })
    };
  });
  return saveInstructorCourses(nextCourses);
}