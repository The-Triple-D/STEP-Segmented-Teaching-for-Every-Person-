const COURSE_API = 'http://localhost:8080/course/api';
const LESSON_API = 'http://localhost:8080/lesson/api';
const SEGMENT_API = 'http://localhost:8080/segment/api';
const CHECKIN_API = 'http://localhost:8080/checkin/api';
const INSTRUCTOR_API = 'http://localhost:8080/instructor/api';

const TRANSITION_START =
  /^(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|next|finally|lastly|however|therefore|in summary|to summarize|for example|for instance|in addition|moreover|meanwhile|as a result|on the other hand|overall)\b[,:]?/i;

const WEAK_RECAP_START =
  /^(?:and then|so for|so we have|so this|now,?\s*(?:this|that|for)|this one|the number of|moving on|i mean|wait,?\s*let'?s|you\s+(?:add|commit|pull|push|check|need|can|have|are)\b)/i;

const DEFINITION_CUE =
  /\b(?:is defined as|refers to|means that|consists of|is the process of|is a type of|is used to)\b/i;

const COMMON_ABBREV =
  /\b(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|sr|jr|inc|corp|fig|no|vol|dept|approx|a\.m|p\.m)\.\s*$/i;

export function countWords(text) {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

export function estimateMinutes(words) {
  return Math.max(1, Math.ceil(words / 200));
}

function collapseStutters(text) {
  return text
    .replace(/\b([A-Za-z0-9]+)(?:[\s,]+)\1\b/gi, '$1')
    .replace(/\b([A-Za-z0-9]+)(?:[\s,]+)\1\b/gi, '$1');
}

export function cleanText(raw) {
  const withoutNoise = String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/^#+\s*/gm, '')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*[-–—]\s*(?:\d{1,2}:\d{2}(?::\d{2})?|end)\b/gi, '')
    .replace(/\b[A-Za-z]\.\s*(?=\n|$)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return collapseStutters(withoutNoise);
}

export function splitSentences(text) {
  const tokens = text.match(/[^.!?]+(?:[.!?]+|$)/g) || [];
  const sentences = [];
  let carry = '';

  for (const rawToken of tokens) {
    const chunk = rawToken.replace(/\s+/g, ' ').trim();
    if (!chunk) continue;

    const combined = carry ? `${carry} ${chunk}` : chunk;
    const endsWithDecimal = /\d\.\s*$/.test(combined);
    const endsWithAbbrev = COMMON_ABBREV.test(combined);
    const singleInitial = /\b[A-Z]\.\s*$/.test(combined);

    if (endsWithDecimal || endsWithAbbrev || singleInitial) {
      carry = combined;
    } else {
      if (combined.length > 2) {
        sentences.push(combined);
      }
      carry = '';
    }
  }

  if (carry.trim().length > 2) {
    sentences.push(carry.trim());
  }

  return sentences;
}

function cleanPointText(sentence) {
  const trimmed = collapseStutters(
    sentence
      .replace(/^(?:to recap,?|to recall,?|and then,?|now,?|so,?|also,?|again,?|moving on,?)\s+/i, '')
      .trim()
  );
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function extractSingleSentence(text) {
  const cleaned = cleanPointText(text);
  if (!cleaned) return '';
  const match = cleaned.match(/^.+?[.!?](?=\s|$)/);
  return (match ? match[0] : cleaned).trim();
}

export function groupIntoStudyPoints(sentences) {
  const points = [];
  let buffer = [];
  let bufferWords = 0;

  for (const rawSentence of sentences) {
    const sentence = cleanPointText(rawSentence);
    if (!sentence) continue;

    const words = countWords(sentence);
    const startsWithTransition = TRANSITION_START.test(sentence);
    const hasColonStructure = /^[^:]{2,40}:\s+\S+/.test(sentence);

    if (
      buffer.length > 0 &&
      (startsWithTransition || hasColonStructure || bufferWords + words > 36)
    ) {
      points.push(buffer.join(' '));
      buffer = [sentence];
      bufferWords = words;
    } else {
      buffer.push(sentence);
      bufferWords += words;
    }
  }

  if (buffer.length > 0) {
    points.push(buffer.join(' '));
  }

  return points;
}

export function pickTopRecapSentence(sentences) {
  if (sentences.length === 0) return '';
  const candidates = sentences.map((s) => extractSingleSentence(s)).filter(Boolean);

  if (candidates.length === 0) return '';
  if (candidates.length === 1) return candidates[0];

  const freq = new Map();
  for (const s of candidates) {
    const tokens = s.toLowerCase().match(/\b[a-z]{5,}\b/g) || [];
    for (const token of tokens) {
      freq.set(token, (freq.get(token) || 0) + 1);
    }
  }

  let bestSentence = candidates[0];
  let bestScore = -999;

  candidates.forEach((candidate, idx) => {
    const words = candidate.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    const wordCount = countWords(candidate);
    if (wordCount < 5) return;

    const termScore =
      words.reduce((sum, w) => sum + (freq.get(w) > 1 ? freq.get(w) : 0), 0) /
      Math.max(1, words.length);

    const positionBonus = idx === 0 ? 0.55 : idx === 1 ? 0.25 : 0;
    const definitionBonus = DEFINITION_CUE.test(candidate) ? 0.8 : 0;
    const lengthBonus = wordCount >= 8 && wordCount <= 24 ? 0.35 : 0;
    const weakStartPenalty = WEAK_RECAP_START.test(candidate) ? -0.85 : 0;
    const incompletePenalty = /[.!?]$/.test(candidate) ? 0 : -0.9;

    const totalScore =
      termScore +
      positionBonus +
      definitionBonus +
      lengthBonus +
      weakStartPenalty +
      incompletePenalty;

    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestSentence = candidate;
    }
  });

  return bestSentence;
}

function mergeShortBuckets(buckets, minWords = 45) {
  if (buckets.length <= 1) return buckets;

  const result = [...buckets];
  let i = 0;
  while (i < result.length) {
    const wc = countWords(result[i].join(' '));
    if (wc < minWords && result.length > 1) {
      if (i > 0) {
        result[i - 1] = [...result[i - 1], ...result[i]];
        result.splice(i, 1);
        i = Math.max(0, i - 1);
        continue;
      } else {
        result[1] = [...result[0], ...result[1]];
        result.splice(0, 1);
        continue;
      }
    }
    i += 1;
  }

  return result;
}

export function buildStudyCards(rawText, targetWords = 250, breakPoints = 'sentence') {
  const cleaned = cleanText(rawText);
  if (!cleaned) return [];

  const overallEndsWithPunctuation = /[.!?]$/.test(cleaned);
  const paragraphs = cleaned.split(/\n\s*\n/).filter(Boolean);
  const tolerance = Math.max(20, Math.round(targetWords * 0.2));
  let buckets = [];

  if (breakPoints === 'paragraph' && paragraphs.length > 1) {
    buckets = paragraphs.map((p) => splitSentences(p)).filter((b) => b.length > 0);
  } else {
    for (const para of paragraphs) {
      const sentences = splitSentences(para);
      let current = [];
      let currentWords = 0;

      for (const s of sentences) {
        const w = countWords(s);
        const nearTarget = currentWords >= targetWords * 0.75;
        const shouldSplitOnCue =
          breakPoints === 'topic'
            ? TRANSITION_START.test(s) && currentWords >= 60
            : nearTarget && TRANSITION_START.test(s);

        if (
          current.length > 0 &&
          (shouldSplitOnCue || currentWords + w > targetWords + tolerance)
        ) {
          buckets.push(current);
          current = [s];
          currentWords = w;
        } else {
          current.push(s);
          currentWords += w;
        }
      }

      if (current.length > 0) {
        buckets.push(current);
      }
    }
  }

  buckets = mergeShortBuckets(buckets, 45);

  return buckets.map((groupSentences, idx) => {
    const fullText = groupSentences.join(' ');
    const isLastCard = idx === buckets.length - 1;
    const isCutOff = isLastCard && !overallEndsWithPunctuation;
    const recap = pickTopRecapSentence(groupSentences);
    const titleWords = recap
      .replace(/[.!?]+$/, '')
      .split(/\s+/)
      .slice(0, 6)
      .join(' ');

    return {
      id: `card-${idx + 1}`,
      index: idx + 1,
      title: titleWords ? `${titleWords}...` : `Segment ${idx + 1}`,
      recap,
      points: groupIntoStudyPoints(groupSentences),
      fullText,
      wordCount: countWords(fullText),
      estimatedMinutes: estimateMinutes(countWords(fullText)),
      isCutOff,
    };
  });
}

function normalizeSegmentKeyPoints(rawKeyPoints) {
  if (!Array.isArray(rawKeyPoints)) return [];
  return rawKeyPoints
    .map((kp) =>
      typeof kp === 'string'
        ? { summary: kp.trim(), detail: null }
        : {
            summary: String(kp?.summary || '').trim(),
            detail: String(kp?.detail || '').trim() || null,
          }
    )
    .filter((kp) => kp.summary.length > 0 || (kp.detail && kp.detail.length > 0));
}

function normalizeSegmentFlashcards(rawFlashcards) {
  if (!Array.isArray(rawFlashcards)) return [];
  return rawFlashcards
    .map((card) => ({
      front: String(card?.front || '').trim(),
      back: String(card?.back || '').trim(),
    }))
    .filter((card) => card.front.length > 0 && card.back.length > 0);
}

async function readJson(res, fallbackMsg) {
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || fallbackMsg || `Request failed (${res.status})`);
  }
  return res.json();
}

function mapBackendStatus(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'PUBLISHED') return 'published';
  if (s === 'SEGMENTS_SUGGESTED' || s === 'SEGMENTS_CONFIRMED') return 'needs-review';
  return 'draft';
}

function toBackendStatus(uiStatus) {
  if (uiStatus === 'published') return 'PUBLISHED';
  if (uiStatus === 'needs-review') return 'SEGMENTS_SUGGESTED';
  return 'DRAFT';
}

function mapCheckInFromBackend(q) {
  if (!q) {
    return {
      id: null,
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      feedbackRight: '',
      feedbackWrong: '',
    };
  }
  const options = [q.optionA || '', q.optionB || '', q.optionC || '', q.optionD || ''];
  const matchIdx = options.findIndex(
    (opt) => opt.trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase()
  );
  return {
    id: q.id,
    prompt: q.questionText || '',
    options,
    correctIndex: matchIdx >= 0 ? matchIdx : 0,
    feedbackRight: q.explanation || '',
    feedbackWrong: '',
  };
}

export async function fetchInstructorCoursesFromBackend(userId, signal) {
  const [coursesRes, lessonsRes, segmentsRes, checkInsRes, instructorsRes] = await Promise.all([
    fetch(`${COURSE_API}/getAllCourses`, { signal }),
    fetch(`${LESSON_API}/getAllLessons`, { signal }),
    fetch(`${SEGMENT_API}/getAllSegments`, { signal }),
    fetch(`${CHECKIN_API}/getAllCheckIns`, { signal }),
    fetch(`${INSTRUCTOR_API}/getAllInstructors`, { signal }).catch(() => ({ ok: false })),
  ]);

  const courses = await readJson(coursesRes, 'Failed to load courses.');
  const lessons = lessonsRes.ok ? await lessonsRes.json() : [];
  const segments = segmentsRes.ok ? await segmentsRes.json() : [];
  const checkIns = checkInsRes.ok ? await checkInsRes.json() : [];
  const instructors = instructorsRes.ok ? await instructorsRes.json() : [];

  const myInstructor = (Array.isArray(instructors) ? instructors : []).find(
    (inst) => inst.userId === userId
  );
  const validInstructorIds = new Set([userId, myInstructor?.id].filter(Boolean));

  const checkInBySegment = new Map();
  for (const q of Array.isArray(checkIns) ? checkIns : []) {
    if (q.segmentId && !checkInBySegment.has(q.segmentId)) {
      checkInBySegment.set(q.segmentId, q);
    }
  }

  const segmentsByLesson = new Map();
  for (const seg of Array.isArray(segments) ? segments : []) {
    const list = segmentsByLesson.get(seg.lessonId) || [];
    list.push(seg);
    segmentsByLesson.set(seg.lessonId, list);
  }

  const lessonsByCourse = new Map();
  for (const lesson of Array.isArray(lessons) ? lessons : []) {
    const list = lessonsByCourse.get(lesson.courseId) || [];
    list.push(lesson);
    lessonsByCourse.set(lesson.courseId, list);
  }

  const relevantCourses = (Array.isArray(courses) ? courses : []).filter(
    (c) => !userId || !c.instructorId || validInstructorIds.has(c.instructorId)
  );

  return relevantCourses.map((course) => {
    const rawLessons = lessonsByCourse.get(course.id) || [];
    const mappedLessons = rawLessons.map((lesson, lIdx) => {
      const rawSegs = (segmentsByLesson.get(lesson.id) || []).sort(
        (a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)
      );

      const mappedSegments = rawSegs.map((seg, sIdx) => {
        const firstLine = String(seg.text || '').split('\n')[0] || '';
        const derivedTitle =
          firstLine.length > 4 && firstLine.length <= 70
            ? firstLine
            : `Segment ${seg.orderIndex || sIdx + 1}`;

        return {
          id: seg.id,
          number: seg.orderIndex || sIdx + 1,
          title: derivedTitle,
          text: seg.text || '',
          keyPoints: normalizeSegmentKeyPoints(seg.keyPoints),
          flashcards: normalizeSegmentFlashcards(seg.flashcards),
          visualAltText: `Concept summary for ${derivedTitle}.`,
          hasCaptions: true,
          completionRate: 0,
          studentsCompleted: 0,
          checkin: mapCheckInFromBackend(checkInBySegment.get(seg.id)),
        };
      });

      return {
        id: lesson.id,
        number: lIdx + 1,
        title: lesson.title,
        status: mapBackendStatus(lesson.status),
        sourceType: lesson.sourceType || 'PDF',
        sourceName: lesson.sourceUrl || `${lesson.title}.txt`,
        segments: mappedSegments,
      };
    });

    return {
      id: course.id,
      title: course.title,
      description: course.description || '',
      instructorId: course.instructorId || null,
      studentCount: 0,
      avgCompletion: 0,
      lessons: mappedLessons,
      modules: mappedLessons,
    };
  });
}

export async function publishLessonToBackend({
  courseId,
  newCourseTitle,
  newCourseDescription,
  instructorId,
  lessonTitle,
  sourceType = 'PDF',
  sourceName = '',
  cards = [],
  autoGenerateQuestions = true,
  status = 'SEGMENTS_SUGGESTED',
}) {
  let targetCourseId = courseId;

  if (newCourseTitle && newCourseTitle.trim()) {
    const courseRes = await fetch(`${COURSE_API}/postNewCourse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instructorId: instructorId || null,
        title: newCourseTitle.trim(),
        description: (newCourseDescription || '').trim(),
      }),
    });
    const createdCourse = await readJson(courseRes, 'Failed to create course.');
    targetCourseId = createdCourse.id;
  }

  if (!targetCourseId) {
    throw new Error('Please select or create a course first.');
  }

  const totalMinutes = cards.reduce(
    (sum, c) => sum + (c.estimatedMinutes || estimateMinutes(c.wordCount || 150)),
    0
  );

  const lessonRes = await fetch(
    `${LESSON_API}/postNewLesson/${encodeURIComponent(targetCourseId)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: lessonTitle.trim(),
        sourceType,
        sourceUrl: sourceName || null,
        status,
        estimatedDuration: Math.max(1, totalMinutes),
      }),
    }
  );
  const createdLesson = await readJson(lessonRes, 'Failed to create lesson.');

  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    const segmentText = card.recap
      ? `${card.recap}\n\n${card.fullText}`
      : card.fullText;

    const segRes = await fetch(
      `${SEGMENT_API}/postNewSegment/${encodeURIComponent(createdLesson.id)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIndex: i + 1,
          text: segmentText,
          keyPoints: normalizeSegmentKeyPoints(card.keyPoints),
          flashcards: normalizeSegmentFlashcards(card.flashcards),
          wordCount: card.wordCount || countWords(segmentText),
          estimatedMinutes: card.estimatedMinutes || estimateMinutes(card.wordCount || 150),
        }),
      }
    );
    const createdSegment = await readJson(segRes, `Failed to save Segment ${i + 1}.`);

    const customPrompt = (card.teacherPrompt || '').trim();
    if (customPrompt || autoGenerateQuestions) {
      const questionText =
        customPrompt ||
        `What is the key takeaway from Segment ${i + 1} of ${lessonTitle.trim()}?`;
      const correctOpt =
        card.recap || `Core concept covered in Segment ${i + 1}`;

      const checkInRes = await fetch(
        `${CHECKIN_API}/postNewCheckIn/${encodeURIComponent(createdSegment.id)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionText,
            optionA: correctOpt,
            optionB: 'An unrelated background detail not covered in this segment',
            optionC: 'Skipping directly to the end of the course without review',
            optionD: null,
            correctAnswer: correctOpt,
            explanation: `Correct. ${correctOpt}`,
          }),
        }
      );
      await readJson(checkInRes, `Failed to save check-in question for Segment ${i + 1}.`);
    }
  }

  return {
    courseId: targetCourseId,
    lessonId: createdLesson.id,
    lessonTitle: createdLesson.title,
    segmentCount: cards.length,
  };
}

export async function saveLessonEditsToBackend(lesson, segments, uiStatus) {
  if (lesson?.id) {
    const lessonRes = await fetch(
      `${LESSON_API}/putLesson?id=${encodeURIComponent(lesson.id)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: lesson.title,
          sourceType: lesson.sourceType || 'PDF',
          sourceUrl: lesson.sourceName || null,
          status: toBackendStatus(uiStatus),
          estimatedDuration: Math.max(
            1,
            segments.reduce((sum, s) => sum + estimateMinutes(countWords(s.text)), 0)
          ),
        }),
      }
    );
    await readJson(lessonRes, 'Failed to update lesson status.');
  }

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg?.id) continue;

    const words = countWords(seg.text);
    const segRes = await fetch(
      `${SEGMENT_API}/putSegment?id=${encodeURIComponent(seg.id)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIndex: i + 1,
          text: seg.text,
          keyPoints: normalizeSegmentKeyPoints(seg.keyPoints),
          flashcards: normalizeSegmentFlashcards(seg.flashcards),
          wordCount: words,
          estimatedMinutes: estimateMinutes(words),
        }),
      }
    );
    await readJson(segRes, `Failed to update Segment ${i + 1}.`);

    const prompt = (seg.checkin?.prompt || '').trim();
    const opts = (seg.checkin?.options || []).map((o) => (o || '').trim());
    if (prompt && opts[0] && opts[1]) {
      const correctIdx = seg.checkin?.correctIndex ?? 0;
      const correctAnswer = opts[correctIdx] || opts[0];
      const payload = {
        questionText: prompt,
        optionA: opts[0],
        optionB: opts[1],
        optionC: opts[2] || null,
        optionD: opts[3] || null,
        correctAnswer,
        explanation: (seg.checkin?.feedbackRight || '').trim() || null,
      };

      if (seg.checkin?.id) {
        const qRes = await fetch(
          `${CHECKIN_API}/putCheckIn?id=${encodeURIComponent(seg.checkin.id)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );
        await readJson(qRes, `Failed to update check-in question ${i + 1}.`);
      } else {
        const qRes = await fetch(
          `${CHECKIN_API}/postNewCheckIn/${encodeURIComponent(seg.id)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );
        await readJson(qRes, `Failed to create check-in question ${i + 1}.`);
      }
    }
  }
}