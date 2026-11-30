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
            wordCount: 245,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Memory works as a three-stage active process: encoding, storage, and retrieval.',
                detail:
                  'Rather than recording events passively like a camera, the brain transforms incoming input (encoding), maintains it over time (storage), and reconstructs it when needed (retrieval).'
              },
              {
                summary: 'Micro-lessons focus on one core concept (~250 words) at a time.',
                detail:
                  'Keeping segments around 250 words prevents working memory overload and gives each concept space to stick.'
              },
              {
                summary: 'Switch freely between Read, Listen, and Visual formats whenever needed.',
                detail:
                  'Every segment supports text-to-speech, concise summaries, captioned audio, and concept diagrams.'
              }
            ],
            flashcards: [
              {
                front: 'What are the three stages of memory?',
                back: 'Encoding, storage, and retrieval.'
              },
              {
                front: 'Why are segments kept around 250 words?',
                back: 'To prevent cognitive overload during study.'
              }
            ],
            conciseText:
              'Human memory operates as an active three-stage process—encoding, storage, and retrieval. Each ~250-word micro-lesson focuses on one concept at a time across Read, Listen, and Visual formats.',
            text:
              'Welcome to Intro to Psychology. In this module, we explore how the human mind takes in everyday experiences, filters what matters, and stores information for later recall. Rather than treating memory like a single video recorder, cognitive psychologists study it as an active three-stage process: encoding, storage, and retrieval.\n\nEach micro-lesson in this course is broken into focused segments of around 250 words so you can absorb one core concept at a time without overload. You can switch between reading, listening with live captions, or viewing structured concept maps at any point.',
            visualCaption: 'Flow diagram showing memory progressing from Encoding to Storage to Retrieval.',
            checkin: {
              question: 'How do cognitive psychologists describe human memory?',
              options: [
                'A passive video recording of every event',
                'An active three-stage process of encoding, storage, and retrieval',
                'A single permanent storage vault with no filtering'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Correct — memory actively encodes, stores, and retrieves information rather than recording passively.'
            }
          },
          {
            id: 'psych-2',
            number: 2,
            title: 'Sensory Registers & Attention',
            durationMin: 3,
            wordCount: 250,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Sensory memory holds raw sights (iconic) and sounds (echoic) briefly.',
                detail:
                  'Iconic visual snapshots last under 0.5 seconds, while echoic auditory traces linger for 3 to 4 seconds.'
              },
              {
                summary: 'Selective attention acts as the gateway from sensory memory into working memory.',
                detail:
                  'Filtering out background distractions lets focused information enter conscious awareness.'
              }
            ],
            flashcards: [
              {
                front: 'How long does iconic (visual) sensory memory last?',
                back: 'Less than half a second.'
              },
              {
                front: 'What moves information out of sensory memory?',
                back: 'Selective attention.'
              }
            ],
            conciseText:
              'Sensory memory holds brief visual snapshots (iconic, <0.5s) and sounds (echoic, 3–4s). Selective attention filters what enters working memory.',
            text:
              'Every second, your eyes, ears, and skin capture far more detail than your conscious mind can process. Sensory memory acts as a brief holding buffer: iconic memory retains visual snapshots for under half a second, while echoic memory holds auditory traces for three to four seconds.\n\nSelective attention acts as the filter that decides what enters awareness. Information you focus on moves forward into working memory, while unattended sensory impressions fade naturally.',
            visualCaption: 'Sensory registers filter incoming sights (<0.5s) and sounds (3–4s) via attention.',
            checkin: {
              question: 'Which process transfers information from sensory registers into working memory?',
              options: [
                'Long-term consolidation',
                'Selective attention',
                'Procedural conditioning'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Right — selective attention filters incoming sensory data into conscious working memory.'
            }
          },
          {
            id: 'psych-3',
            number: 3,
            title: 'Working Memory & Chunking',
            durationMin: 3,
            wordCount: 248,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Working memory actively manipulates a small amount of information for 15–30 seconds.',
                detail:
                  'Without rehearsal, capacity is limited to roughly four to seven meaningful items.'
              },
              {
                summary: 'Chunking groups individual items into meaningful units to expand effective capacity.',
                detail:
                  'Grouping "C-I-T-U-2-0-2-6" into two chunks ("CITU" and "2026") frees space for deeper reasoning.'
              }
            ],
            flashcards: [
              {
                front: 'What is chunking?',
                back: 'Grouping separate pieces of info into larger, meaningful units.'
              }
            ],
            conciseText:
              'Working memory holds 4–7 items for 15–30 seconds without rehearsal. Chunking groups separate bits into meaningful units to expand capacity.',
            text:
              'Working memory is your mental workspace—used when holding a phone number in mind or following multi-step instructions. Without rehearsal, items remain active for roughly 15 to 30 seconds and capacity is limited to around four to seven meaningful items.\n\nChunking overcomes this bottleneck by grouping isolated bits into familiar patterns. Remembering "C-I-T-U-2-0-2-6" as two meaningful chunks ("CITU" and "2026") frees space for deeper reasoning.',
            visualCaption: 'Chunking groups 8 individual characters into 2 meaningful blocks.',
            checkin: {
              question: 'How does chunking help working memory?',
              options: [
                'It permanently eliminates the need for sleep',
                'It groups separate items into meaningful units to hold more information',
                'It turns visual memories into reflexes'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Exactly — chunking organizes separate elements into compact, meaningful units.'
            }
          },
          {
            id: 'psych-4',
            number: 4,
            title: 'Memory & Encoding — Part 2',
            durationMin: 4,
            wordCount: 255,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Deep (semantic) encoding links new ideas to existing knowledge and meaning.',
                detail:
                  'Explaining an idea in your own words or linking it to examples creates multiple retrieval pathways.'
              },
              {
                summary: 'Shallow encoding relies on surface features like font or sound alone.',
                detail:
                  'Surface visual or acoustic processing fades quickly without conceptual connections.'
              }
            ],
            flashcards: [
              {
                front: 'Which produces stronger recall: shallow or semantic encoding?',
                back: 'Semantic (meaning-based) encoding.'
              }
            ],
            conciseText:
              'Deep semantic encoding links concepts to meaning and existing knowledge, producing far stronger recall than shallow surface processing.',
            text:
              'Not all encoding produces equally durable memories. Shallow processing focuses on surface traits—such as how a word looks or rhymes—which fades quickly. Deep, semantic encoding connects a new concept to its meaning, real-world examples, and what you already know.\n\nWhen you explain an idea in your own words or compare it to a familiar situation, you build multiple retrieval pathways that make recall far easier later.',
            visualCaption: 'Encoding → Storage → Retrieval pipeline strengthened by semantic meaning.',
            checkin: {
              question: 'Which sequence correctly orders the three stages of memory?',
              options: [
                'Retrieval → Storage → Encoding',
                'Encoding → Storage → Retrieval',
                'Storage → Encoding → Retrieval',
                'Sensory → Retrieval → Storage'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Well done — information must be encoded first, stored second, and retrieved third.'
            }
          },
          {
            id: 'psych-5',
            number: 5,
            title: 'Long-Term Storage & Consolidation',
            durationMin: 2,
            wordCount: 240,
            formats: ['Read', 'Listen'],
            keyPoints: [
              {
                summary: 'Consolidation stabilizes fragile new memories into durable neural networks.',
                detail:
                  'Synaptic consolidation strengthens connections between neurons over time.'
              },
              {
                summary: 'Sleep and spaced rest periods play a key role in strengthening storage.',
                detail:
                  'Taking breaks after studying lets the brain replay and stabilize newly learned material.'
              }
            ],
            flashcards: [
              {
                front: 'What is memory consolidation?',
                back: 'The gradual stabilization of newly encoded memories into long-term storage.'
              }
            ],
            conciseText:
              'Long-term memory stores vast knowledge once synaptic consolidation—supported by breaks and sleep—stabilizes fragile new neural connections.',
            text:
              'Long-term memory has virtually unlimited capacity, storing facts, personal experiences, and learned skills for years. However, newly encoded memories remain fragile until synaptic consolidation strengthens the connections between neurons.\n\nTaking breaks and getting adequate sleep after studying allows your brain to replay and stabilize newly learned material without interference.',
            visualCaption: 'Short-term memory stabilizing into long-term storage through consolidation.',
            checkin: {
              question: 'What is memory consolidation?',
              options: [
                'Forgetting irrelevant details during an exam',
                'The gradual stabilization of newly encoded memories into long-term storage',
                'Repeating a number out loud for five seconds'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Correct — consolidation stabilizes fragile memories for durable long-term storage.'
            }
          },
          {
            id: 'psych-6',
            number: 6,
            title: 'Retrieval Cues & Context Effects',
            durationMin: 2,
            wordCount: 244,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Retrieval cues act as triggers that unlock stored memories.',
                detail:
                  'Locations, keywords, smells, and emotional states can activate associated memories.'
              },
              {
                summary: 'Context-dependent memory improves recall when study and recall environments match.',
                detail:
                  'Self-quizzing without notes builds strong retrieval pathways even with minimal cues.'
              }
            ],
            flashcards: [
              {
                front: 'Why does self-quizzing improve exam performance?',
                back: 'It strengthens retrieval pathways for locating stored knowledge.'
              }
            ],
            conciseText:
              'Many memory lapses happen because a retrieval cue is missing. Self-quizzing trains your brain to locate stored concepts with minimal cues.',
            text:
              'Often when a memory feels "lost," the information is still stored—it simply lacks the right retrieval cue. Smells, locations, keywords, and emotional states can all serve as cues that activate associated memories.\n\nPracticing active recall—testing yourself without looking at notes—trains your brain to locate stored concepts even with minimal cues.',
            visualCaption: 'Retrieval cues unlocking associated memories in long-term storage.',
            checkin: {
              question: 'Why does self-quizzing improve exam performance?',
              options: [
                'It strengthens retrieval pathways for locating stored knowledge',
                'It bypasses encoding altogether',
                'It increases sensory register duration to ten minutes'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation:
                'Right — practicing retrieval strengthens the pathways needed to access stored memories.'
            }
          },
          {
            id: 'psych-7',
            number: 7,
            title: 'Forgetting Curves & Interference',
            durationMin: 2,
            wordCount: 238,
            formats: ['Read', 'Visual'],
            keyPoints: [
              {
                summary: 'Ebbinghaus showed forgetting drops steeply at first, then levels off.',
                detail:
                  'The largest share of unreviewed material fades within the first 24 hours.'
              },
              {
                summary: 'Spaced repetition flattens the forgetting curve with minimal effort.',
                detail:
                  'Reviewing across spaced intervals beats single marathon cramming sessions.'
              }
            ],
            flashcards: [
              {
                front: 'How do you flatten the Ebbinghaus forgetting curve?',
                back: 'Review material in spaced intervals over time rather than cramming.'
              }
            ],
            conciseText:
              'Most unreviewed material fades within 24 hours. Reviewing across spaced intervals resets the forgetting curve and builds lasting retention.',
            text:
              'Hermann Ebbinghaus discovered that we lose the largest share of unreviewed material within the first 24 hours, after which the rate of forgetting slows down dramatically.\n\nReviewing material across spaced intervals—rather than cramming in a single marathon session—resets the forgetting curve and builds lasting retention.',
            visualCaption: 'Ebbinghaus forgetting curve flattened by spaced review sessions.',
            checkin: {
              question: 'What is the most effective way to flatten the Ebbinghaus forgetting curve?',
              options: [
                'Rereading notes once right before bed',
                'Reviewing material in spaced intervals over time',
                'Studying without taking any breaks for six hours'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Exactly — spaced reviews reinforce memory just before it fades.'
            }
          },
          {
            id: 'psych-8',
            number: 8,
            title: 'Module Wrap-Up & Synthesis',
            durationMin: 2,
            wordCount: 235,
            formats: ['Read', 'Listen'],
            keyPoints: [
              {
                summary: 'Attention gates encoding, deep meaning strengthens storage, and spaced recall unlocks retrieval.',
                detail:
                  'Summarizing concepts from memory in your own words exercises both semantic encoding and retrieval.'
              }
            ],
            flashcards: [
              {
                front: 'Which study habit combines semantic encoding and retrieval practice?',
                back: 'Closing your notes and explaining the concept in your own words.'
              }
            ],
            conciseText:
              'Focusing attention, linking ideas to meaning, resting for consolidation, and practicing spaced retrieval form a repeatable study system.',
            text:
              'Across this module, you traced how fleeting sensory impressions become lasting knowledge. Focusing attention, linking concepts to meaning, resting to allow consolidation, and practicing spaced retrieval work together as a calm, repeatable study system.\n\nWhen you are ready, complete the final check-in below to wrap up Module 1 and unlock Module 2.',
            visualCaption: 'Synthesis loop: Attention → Semantic Encoding → Consolidation → Spaced Recall.',
            checkin: {
              question: 'Which study habit combines semantic encoding and retrieval practice?',
              options: [
                'Highlighting every sentence in yellow',
                'Closing your notes and explaining the concept in your own words',
                'Listening to background music while skimming headings'
              ],
              correctIndex: 1,
              answerIndex: 1,
              explanation:
                'Great job — summarizing from memory exercises both deep meaning and active retrieval.'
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
            wordCount: 242,
            formats: ['Read', 'Listen'],
            keyPoints: [
              {
                summary: 'Heuristics are mental shortcuts that save energy during everyday decisions.',
                detail:
                  'They allow rapid everyday judgments without calculating full probabilities from scratch.'
              },
              {
                summary: 'Predictable errors happen when shortcuts are applied outside their sweet spot.',
                detail:
                  'Cognitive biases arise when fast heuristics systematically steer judgment off course.'
              }
            ],
            flashcards: [
              {
                front: 'What is a cognitive heuristic?',
                back: 'A mental shortcut used to make quick judgments efficiently.'
              }
            ],
            conciseText:
              'Heuristics are energy-saving mental rules of thumb. Cognitive biases occur when those shortcuts systematically skew our judgment.',
            text:
              'The human brain makes thousands of judgments each day. Rather than calculating probabilities from scratch every time, we rely on heuristics—fast rules of thumb that usually work well with minimal mental effort.\n\nCognitive biases occur when those helpful shortcuts systematically steer our judgment off course.',
            visualCaption: 'Fast heuristic shortcuts vs. systematic cognitive bias.',
            checkin: {
              question: 'What is a cognitive heuristic?',
              options: [
                'A mental shortcut used to make quick judgments efficiently',
                'A neurological disorder affecting vision',
                'A formal mathematical proof'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — heuristics are fast mental rules of thumb.'
            }
          },
          {
            id: 'psych-m2-2',
            number: 2,
            title: 'Confirmation Bias in Everyday Decisions',
            durationMin: 2,
            wordCount: 238,
            formats: ['Read', 'Listen'],
            keyPoints: [
              {
                summary: 'Confirmation bias favors evidence that supports existing beliefs.',
                detail:
                  'We naturally notice confirming facts and overlook evidence that challenges our initial hunch.'
              },
              {
                summary: 'Actively searching for disconfirming evidence balances judgment.',
                detail:
                  'Asking what evidence would disprove an assumption keeps troubleshooting objective.'
              }
            ],
            flashcards: [
              {
                front: 'How do you counter confirmation bias?',
                back: 'Actively ask what evidence would prove your current assumption wrong.'
              }
            ],
            conciseText:
              'Confirmation bias makes us favor evidence that backs our existing beliefs. Actively looking for disconfirming evidence balances judgment.',
            text:
              'Once we form an initial hunch, we naturally notice facts that back it up and overlook evidence that challenges it. This tendency—confirmation bias—affects everything from troubleshooting code to evaluating news.\n\nA practical safeguard is asking, "What evidence would prove my current assumption wrong?"',
            visualCaption: 'Filtering supporting vs. disconfirming evidence.',
            checkin: {
              question: 'How does confirmation bias influence how we evaluate information?',
              options: [
                'It makes us seek out and favor evidence that confirms what we already believe',
                'It causes us to forget recent events immediately',
                'It forces us to weigh every perspective equally'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Right — confirmation bias selectively favors supporting evidence.'
            }
          },
          {
            id: 'psych-m2-3',
            number: 3,
            title: 'Availability & Representativeness Heuristics',
            durationMin: 3,
            wordCount: 244,
            formats: ['Read', 'Visual'],
            keyPoints: [
              {
                summary: 'The availability heuristic judges likelihood by how easily examples come to mind.',
                detail:
                  'Recent headlines feel more probable than quieter everyday risks.'
              },
              {
                summary: 'Vivid or recent stories feel more common than base-rate statistics show.',
                detail:
                  'Checking base-rate data grounds intuition in actual statistical frequency.'
              }
            ],
            flashcards: [
              {
                front: 'What does the availability heuristic mistake?',
                back: 'It mistakes ease of recalling vivid examples for actual statistical frequency.'
              }
            ],
            conciseText:
              'The availability heuristic judges likelihood by how easily vivid examples come to mind. Checking actual base rates grounds intuition.',
            text:
              'If a dramatic event was just in the headlines, it feels far more probable than quieter, everyday risks. The availability heuristic mistakes ease of recall for statistical frequency.\n\nChecking actual base rates helps ground our intuition in reality.',
            visualCaption: 'Vivid recall ease vs. actual statistical base rates.',
            checkin: {
              question: 'Why do people often overestimate rare but dramatic events?',
              options: [
                'Vivid examples are easier to recall, triggering the availability heuristic',
                'Rare events always happen more often than common ones',
                'Working memory holds infinite statistics'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — vivid memories come to mind easily, inflating perceived likelihood.'
            }
          },
          {
            id: 'psych-m2-4',
            number: 4,
            title: 'Anchoring & Framing Effects',
            durationMin: 2,
            wordCount: 232,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Anchoring happens when an initial number skews later estimates.',
                detail:
                  'Even arbitrary initial figures pull subsequent price or timeline estimates toward them.'
              },
              {
                summary: 'Framing shows that identical facts feel different depending on wording.',
                detail:
                  'A "90% survival rate" feels much safer than a "10% mortality rate" despite identical math.'
              }
            ],
            flashcards: [
              {
                front: 'What is the framing effect?',
                back: 'Making different choices depending on how equivalent information is worded.'
              }
            ],
            conciseText:
              'Anchoring skews estimates toward the first number heard, while framing changes decisions based on how identical facts are worded.',
            text:
              'When estimating an unfamiliar price or project timeline, the very first number we hear serves as an anchor—even when we know it is arbitrary. Similarly, describing a treatment as having a "90% survival rate" feels much safer than a "10% mortality rate," despite identical math.',
            visualCaption: 'Initial anchor values and positive vs. negative wording frames.',
            checkin: {
              question: 'What is the framing effect?',
              options: [
                'Making different choices depending on how equivalent information is worded',
                'Remembering only the first item in a list',
                'Grouping numbers into chunks of four'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Exactly — framing alters decisions based on how the same facts are presented.'
            }
          },
          {
            id: 'psych-m2-5',
            number: 5,
            title: 'Hindsight & Overconfidence Biases',
            durationMin: 3,
            wordCount: 230,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Hindsight bias makes past outcomes feel predictable after they happen ("I knew it all along").',
                detail:
                  'Learning an outcome subtly rewrites how uncertain we remember feeling beforehand.'
              },
              {
                summary: 'Overconfidence leads us to underestimate how long tasks will take.',
                detail:
                  'Writing down predictions before an outcome happens keeps hindsight bias in check.'
              }
            ],
            flashcards: [
              {
                front: 'Which phrase captures hindsight bias?',
                back: '"I knew it all along."'
              }
            ],
            conciseText:
              'Hindsight bias makes outcomes seem predictable after the fact, while overconfidence underestimates task timelines.',
            text:
              'Once we know how a story or exam ends, our memory subtly rewrites how uncertain we felt beforehand. Recording predictions before an outcome happens keeps hindsight bias in check.',
            visualCaption: 'Pre-outcome uncertainty vs. post-outcome hindsight reconstruction.',
            checkin: {
              question: 'Which phrase best captures hindsight bias?',
              options: [
                '"I knew it all along"',
                '"I have never seen this before"',
                '"Let me check the base rate first"'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Right — hindsight bias makes outcomes seem obvious only after the fact.'
            }
          },
          {
            id: 'psych-m2-6',
            number: 6,
            title: 'Debiasing Strategies & Critical Reflection',
            durationMin: 2,
            wordCount: 234,
            formats: ['Read', 'Listen'],
            keyPoints: [
              {
                summary: 'Slowing down on high-stakes choices reduces heuristic errors.',
                detail:
                  'Pausing on irreversible decisions lets deliberate reasoning verify intuitive shortcuts.'
              },
              {
                summary: 'Checklists and outside perspectives counter blind spots.',
                detail:
                  'Checking base rates or inviting a second opinion leads to clearer decisions.'
              }
            ],
            flashcards: [
              {
                front: 'When should you pause and check for cognitive biases?',
                back: 'During high-stakes or irreversible decisions.'
              }
            ],
            conciseText:
              'We keep heuristics for routine choices, but pausing on high-stakes decisions to check base rates and invite second opinions prevents costly errors.',
            text:
              'We cannot turn off heuristics completely—nor would we want to, since they keep daily life effortless. Instead, recognizing high-stakes moments and pausing to check base rates or invite a second opinion leads to clearer, calmer decisions.',
            visualCaption: 'Pause → Check Base Rates → Second Opinion debiasing loop.',
            checkin: {
              question: 'When is it most helpful to pause and check for cognitive biases?',
              options: [
                'During high-stakes or irreversible decisions',
                'When choosing which sock to put on first',
                'Never, because heuristics are always 100% accurate'
              ],
              correctIndex: 0,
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
            wordCount: 236,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Well-defined problems have clear starting states, rules, and goal criteria.',
                detail:
                  'Puzzles like a Rubik’s cube have unambiguous rules and finished states.'
              },
              {
                summary: 'Ill-defined problems require clarifying goals before searching for solutions.',
                detail:
                  'Open-ended projects require defining what a successful outcome looks like first.'
              }
            ],
            flashcards: [
              {
                front: 'What distinguishes an ill-defined problem?',
                back: 'Its goal state and constraints are open-ended and need clarification.'
              }
            ],
            conciseText:
              'Well-defined problems have clear rules and end states, while ill-defined problems require clarifying goals and constraints first.',
            text:
              'Solving a Rubik’s cube is a well-defined problem: the rules and finished state are unambiguous. Designing a community project or writing an essay is ill-defined, because part of the work is deciding what a good outcome looks like.',
            visualCaption: 'Comparison of well-defined rules vs. open-ended ill-defined goals.',
            checkin: {
              question: 'What distinguishes an ill-defined problem?',
              options: [
                'Its goal state and constraints are open-ended and need clarification',
                'It can always be solved in one step',
                'It has no possible solutions'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — ill-defined problems require defining goals and constraints first.'
            }
          },
          {
            id: 'psych-m3-2',
            number: 2,
            title: 'Algorithms vs. Heuristic Search',
            durationMin: 3,
            wordCount: 232,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Algorithms guarantee a correct solution if followed step by step.',
                detail:
                  'Systematic rules check valid steps until the exact answer is reached.'
              },
              {
                summary: 'Means-ends analysis reduces the gap between current state and goal.',
                detail:
                  'Breaking a large problem space into smaller subgoals makes complex search manageable.'
              }
            ],
            flashcards: [
              {
                front: 'What is the main advantage of an algorithm?',
                back: 'It guarantees a correct solution when applied properly.'
              }
            ],
            conciseText:
              'Algorithms guarantee accuracy through systematic steps, while means-ends analysis breaks large problem spaces into smaller subgoals.',
            text:
              'An algorithm systematically checks every valid step until the answer is guaranteed. When a problem space is huge, means-ends analysis breaks the journey into smaller subgoals.',
            visualCaption: 'Algorithmic exhaustive steps vs. means-ends subgoal reduction.',
            checkin: {
              question: 'What is the main advantage of an algorithm?',
              options: [
                'It guarantees a correct solution when applied properly',
                'It never requires any steps',
                'It relies purely on guesswork'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Right — algorithms guarantee accuracy through systematic steps.'
            }
          },
          {
            id: 'psych-m3-3',
            number: 3,
            title: 'Functional Fixedness & Mental Set',
            durationMin: 3,
            wordCount: 234,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Functional fixedness limits seeing new uses for familiar objects.',
                detail:
                  'Viewing an object strictly in its traditional role blocks unconventional solutions.'
              },
              {
                summary: 'Stepping away briefly helps break rigid mental sets.',
                detail:
                  'Reframing a problem’s parts unlocks creative alternatives.'
              }
            ],
            flashcards: [
              {
                front: 'What is functional fixedness?',
                back: 'Difficulty seeing novel uses for an object beyond its familiar function.'
              }
            ],
            conciseText:
              'Functional fixedness locks thinking into an object’s traditional role. Reframing parts and taking brief breaks unlocks fresh uses.',
            text:
              'Functional fixedness occurs when we only view an object in its traditional role—like overlooking a coin when we need a flathead screwdriver. Reframing the problem’s parts unlocks creative alternatives.',
            visualCaption: 'Breaking functional fixedness by reframing object properties.',
            checkin: {
              question: 'What is functional fixedness?',
              options: [
                'Difficulty seeing novel uses for an object beyond its familiar function',
                'Memorizing a list in alphabetical order',
                'Solving math problems twice as fast'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Exactly — functional fixedness locks our thinking into conventional uses.'
            }
          },
          {
            id: 'psych-m3-4',
            number: 4,
            title: 'Analogical Reasoning & Insight',
            durationMin: 3,
            wordCount: 228,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Analogical reasoning maps structure from a solved problem onto a new one.',
                detail:
                  'Recognizing shared underlying structure transfers proven solutions across domains.'
              }
            ],
            flashcards: [
              {
                front: 'How does analogical reasoning support problem solving?',
                back: 'By transferring underlying solution structure from a familiar problem to a new one.'
              }
            ],
            conciseText:
              'Analogical reasoning solves new challenges by mapping the underlying solution structure from an already-solved problem.',
            text:
              'Many breakthroughs happen when we notice that a new challenge shares the same underlying structure as a problem we already solved in another domain.',
            visualCaption: 'Mapping structural relationships from source problem to target problem.',
            checkin: {
              question: 'How does analogical reasoning support problem solving?',
              options: [
                'By transferring the underlying solution structure from a familiar problem to a new one',
                'By ignoring past experience completely',
                'By memorizing surface details only'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — analogies transfer structural patterns across domains.'
            }
          },
          {
            id: 'psych-m3-5',
            number: 5,
            title: 'Structured Problem-Solving Synthesis',
            durationMin: 2,
            wordCount: 225,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Define the goal, break into subgoals, test solutions, and reflect.',
                detail:
                  'Structured decomposition turns overwhelming problems into calm, manageable steps.'
              }
            ],
            flashcards: [
              {
                front: 'What is a helpful first step for an overwhelming problem?',
                back: 'Clarify the goal state and break the problem into smaller subgoals.'
              }
            ],
            conciseText:
              'Clarifying the goal, breaking work into subgoals, testing solutions, and reflecting turns complex challenges into manageable steps.',
            text:
              'Combining clear goal framing, subgoal decomposition, and fresh perspective turns complex challenges into manageable steps.',
            visualCaption: 'Goal Framing → Subgoals → Test → Reflect workflow.',
            checkin: {
              question: 'What is a helpful first step when facing an overwhelming problem?',
              options: [
                'Clarify the goal state and break the problem into smaller subgoals',
                'Skip understanding the problem and guess randomly',
                'Assume only one rigid approach exists'
              ],
              correctIndex: 0,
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
            wordCount: 242,
            formats: ['Read', 'Visual'],
            keyPoints: [
              {
                summary: 'Arrays store elements side-by-side in contiguous memory slots.',
                detail:
                  'Adjacent storage in RAM maximizes CPU cache locality.'
              },
              {
                summary: 'Index lookup runs in O(1) constant time.',
                detail:
                  'Address calculation uses base_address + (index × element_size), though middle insertions require O(n) shifting.'
              }
            ],
            flashcards: [
              {
                front: 'Why is accessing an array element by index O(1)?',
                back: 'Elements sit in contiguous memory so the address can be computed directly.'
              }
            ],
            conciseText:
              'Arrays store equal-sized items side-by-side in memory for O(1) index lookup, though middle insertions require O(n) shifting.',
            text:
              'An array places items right next to each other in memory. Because every slot has the exact same byte size, the computer calculates any element’s address immediately using its index in O(1) time.\n\nThe trade-off appears when inserting or deleting in the middle, which requires shifting neighboring elements.',
            visualCaption: 'Contiguous memory slots indexed sequentially for O(1) lookup.',
            checkin: {
              question: 'Why is accessing an array element by index O(1)?',
              options: [
                'Elements sit in contiguous memory so the address can be computed directly',
                'The computer searches from the start every time',
                'Arrays automatically sort themselves'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — contiguous memory layout allows direct address calculation.'
            }
          },
          {
            id: 'ds-2',
            number: 2,
            title: 'Linked Lists & Pointer Traversal',
            durationMin: 3,
            wordCount: 246,
            formats: ['Read', 'Listen', 'Visual'],
            keyPoints: [
              {
                summary: 'Linked list nodes store data plus a reference to the next node.',
                detail:
                  'Scattered heap allocation allows dynamic growth without resizing a contiguous array.'
              },
              {
                summary: 'Insertions at known positions avoid shifting entire blocks of memory.',
                detail:
                  'Updating pointers takes O(1) at a known node, while searching takes O(n) from the head.'
              }
            ],
            flashcards: [
              {
                front: 'How does a singly linked list locate the 5th element?',
                back: 'By following next pointers sequentially starting from the head node.'
              }
            ],
            conciseText:
              'Linked lists connect scattered nodes via pointers—avoiding memory shifts on known insertions, while lookup walks sequentially in O(n) time.',
            text:
              'Unlike arrays, a linked list scatters nodes across memory and connects them with pointers. Adding or removing a node only updates neighboring references, though finding an item requires walking node by node in O(n) time.',
            visualCaption: 'Singly linked list nodes linked via next pointers from head to tail.',
            checkin: {
              question: 'How does a singly linked list locate the 5th element?',
              options: [
                'By following next pointers sequentially starting from the head node',
                'By jumping straight to memory offset 5',
                'Using a binary search tree'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Right — linked lists traverse node-by-node from the head.'
            }
          },
          {
            id: 'ds-3',
            number: 3,
            title: 'Queues (FIFO) & Scheduling',
            durationMin: 2,
            wordCount: 235,
            formats: ['Read', 'Visual'],
            keyPoints: [
              {
                summary: 'Queues follow First-In, First-Out (FIFO) ordering.',
                detail:
                  'Items are processed strictly in arrival order.'
              },
              {
                summary: 'Enqueue adds to the rear; dequeue removes from the front.',
                detail:
                  'Used in OS task scheduling, print spoolers, and breadth-first search.'
              }
            ],
            flashcards: [
              {
                front: 'Which ordering rule does a Queue enforce?',
                back: 'First-In, First-Out (FIFO).'
              }
            ],
            conciseText:
              'Queues enforce First-In, First-Out (FIFO) order—enqueueing at the rear and dequeueing from the front for fair scheduling.',
            text:
              'A queue models a fair waiting line: the first task added is the first task served. Operating systems, print spoolers, and breadth-first search rely on FIFO queues to process items in arrival order.',
            visualCaption: 'FIFO Queue: Enqueue at rear → Dequeue at front.',
            checkin: {
              question: 'Which ordering rule does a Queue enforce?',
              options: [
                'First-In, First-Out (FIFO)',
                'Last-In, First-Out (LIFO)',
                'Random selection'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Exactly — queues process elements in First-In, First-Out order.'
            }
          },
          {
            id: 'ds-4',
            number: 4,
            title: 'Stacks (LIFO) in Practice',
            durationMin: 2,
            wordCount: 234,
            formats: ['Read', 'Visual'],
            keyPoints: [
              {
                summary: 'Stacks follow Last-In, First-Out (LIFO) ordering.',
                detail:
                  'The most recently added element is always removed first.'
              },
              {
                summary: 'Push adds to the top; pop removes from the top.',
                detail:
                  'Powers editor Undo histories, browser back stacks, and function call frames.'
              }
            ],
            flashcards: [
              {
                front: 'Which real-world feature is typically powered by a Stack?',
                back: 'An editor’s Undo history (Last-In, First-Out).'
              }
            ],
            conciseText:
              'Stacks enforce Last-In, First-Out (LIFO) order—pushing and popping at the top to power Undo histories and function call stacks.',
            text:
              'Think of a stack of plates: you place a new plate on top (push) and take the topmost plate off first (pop). Browser back-history, undo buttons, and function call stacks all rely on LIFO behavior.',
            visualCaption: 'LIFO Stack: Push and Pop at the top pointer.',
            checkin: {
              question: 'Which real-world feature is typically powered by a Stack?',
              options: [
                'An editor’s Undo history',
                'A supermarket checkout line',
                'A round-robin printer queue'
              ],
              correctIndex: 0,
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
            wordCount: 230,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Every recursive function needs a base case and a smaller subproblem.',
                detail:
                  'Without a reachable base case, recursive frames exhaust the call stack.'
              }
            ],
            flashcards: [
              {
                front: 'What prevents a recursive function from running forever?',
                back: 'A well-defined base case.'
              }
            ],
            conciseText:
              'Recursion solves problems by reducing inputs toward a stopping condition called the base case.',
            text:
              'Recursion solves a problem by calling the same function on a smaller input until reaching a clear stopping condition called the base case.',
            visualCaption: 'Recursive calls unwinding once the base case is reached.',
            checkin: {
              question: 'What prevents a recursive function from running forever?',
              options: [
                'A well-defined base case',
                'An infinite while loop',
                'Removing all parameters'
              ],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — the base case stops further recursive calls.'
            }
          },
          {
            id: 'ds-m2-2',
            number: 2,
            title: 'Binary Trees & Node Structure',
            durationMin: 3,
            wordCount: 228,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Each node in a binary tree has at most two children: left and right.',
                detail:
                  'Hierarchical data branches downward from a single root node.'
              }
            ],
            flashcards: [
              {
                front: 'At most how many children can a node have in a binary tree?',
                back: 'Two (left and right).'
              }
            ],
            conciseText:
              'Binary trees organize hierarchical data from a root node where each node has at most two children: left and right.',
            text:
              'Trees represent hierarchical data starting from a single root node. In a binary tree, every node links to at most a left child and a right child.',
            visualCaption: 'Binary tree root branching to left and right child nodes.',
            checkin: {
              question: 'At most how many children can a node have in a binary tree?',
              options: ['Two', 'One', 'Ten'],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Right — binary tree nodes have at most two children.'
            }
          },
          {
            id: 'ds-m2-3',
            number: 3,
            title: 'Binary Search Trees (BST)',
            durationMin: 3,
            wordCount: 232,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'Left subtree values are smaller; right subtree values are larger.',
                detail:
                  'This ordering property halves the remaining search space at each step when balanced.'
              }
            ],
            flashcards: [
              {
                front: 'Where do values smaller than the root go in a Binary Search Tree?',
                back: 'In the left subtree.'
              }
            ],
            conciseText:
              'In a Binary Search Tree, smaller keys go left and larger keys go right, cutting search space in half at each step.',
            text:
              'A Binary Search Tree orders keys so every left descendant is smaller than its parent and every right descendant is larger, cutting search space in half at each step when balanced.',
            visualCaption: 'BST invariant: Left < Parent < Right.',
            checkin: {
              question: 'Where do values smaller than the root go in a Binary Search Tree?',
              options: ['In the left subtree', 'In the right subtree', 'At the very bottom only'],
              correctIndex: 0,
              answerIndex: 0,
              explanation: 'Correct — smaller keys belong in the left subtree.'
            }
          },
          {
            id: 'ds-m2-4',
            number: 4,
            title: 'Tree Traversal Strategies',
            durationMin: 3,
            wordCount: 234,
            formats: ['Read'],
            keyPoints: [
              {
                summary: 'In-order traversal on a BST visits keys in sorted ascending order.',
                detail:
                  'Walking Left → Root → Right outputs BST elements from smallest to largest.'
              }
            ],
            flashcards: [
              {
                front: 'Which traversal visits a Binary Search Tree in sorted ascending order?',
                back: 'In-order (Left, Root, Right).'
              }
            ],
            conciseText:
              'Depth-first tree traversals include pre-order, in-order, and post-order. In-order (Left, Root, Right) visits BST keys in ascending order.',
            text:
              'Depth-first traversals visit nodes in pre-order, in-order, or post-order. Walking a Binary Search Tree in-order (Left, Root, Right) naturally produces elements in sorted order.',
            visualCaption: 'In-order BST traversal: Left → Root → Right.',
            checkin: {
              question: 'Which traversal visits a Binary Search Tree in sorted ascending order?',
              options: ['In-order (Left, Root, Right)', 'Post-order', 'Random walk'],
              correctIndex: 0,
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
  resume: null,
  lowStim: false,
  textScale: 1,
  highContrast: false,
  preferredFormat: 'Read'
};

export const DEFAULT_PREFS = {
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

export function getDisplayPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch (e) {
    return { ...DEFAULT_PREFS };
  }
}

export function saveDisplayPrefs(nextPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
  } catch (e) {
    return nextPrefs;
  }
  return nextPrefs;
}

export function updateDisplayPrefs(updater) {
  const current = getDisplayPrefs();
  const updated = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  return saveDisplayPrefs(updated);
}

export function getAllCourseSegments(course) {
  if (!course || !Array.isArray(course.modules)) return [];
  return course.modules.flatMap((mod) => mod.segments || []);
}

export const getCourseSegments = getAllCourseSegments;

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

export function updateStudentState(updater) {
  const current = getStudentState();
  const updated = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  return saveStudentState(updated);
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

export function getModuleProgress(mod, completedIds = []) {
  const segs = Array.isArray(mod?.segments) ? mod.segments : [];
  const totalCount = segs.length;
  const completedCount = segs.filter((s) => completedIds.includes(s.id)).length;
  const totalMin = segs.reduce((sum, s) => sum + (Number(s.durationMin) || 2), 0);
  const percent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, totalMin, percent };
}

export function getCourseProgress(course, completedIds = []) {
  const segs = getAllCourseSegments(course);
  const totalCount = segs.length;
  const completedCount = segs.filter((s) => completedIds.includes(s.id)).length;
  const percent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent };
}

export function computeBadges(state = getStudentState()) {
  const completedCount = Array.isArray(state?.completedSegmentIds)
    ? state.completedSegmentIds.length
    : 0;
  const streakDays = Number(state?.streakDays) || 0;

  const anyCourseComplete = COURSES.some((course) => {
    const { completedCount: done, totalCount } = getCourseProgress(
      course,
      state?.completedSegmentIds || []
    );
    return totalCount > 0 && done === totalCount;
  });

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your very first micro-lesson segment.',
      unlocked: completedCount >= 1
    },
    {
      id: 'three-day-rhythm',
      title: '3-Day Rhythm',
      description: 'Study across 3 consecutive days at a steady pace.',
      unlocked: streakDays >= 3
    },
    {
      id: 'five-segment-focus',
      title: '5-Segment Focus',
      description: 'Complete 5 micro-lesson segments across your courses.',
      unlocked: completedCount >= 5
    },
    {
      id: 'course-finisher',
      title: 'Course Finisher',
      description: 'Complete every segment in an enrolled course.',
      unlocked: anyCourseComplete
    }
  ];
}