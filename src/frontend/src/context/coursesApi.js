const COURSE_API = 'http://localhost:8080/course/api';
const LESSON_API = 'http://localhost:8080/lesson/api';
const SEGMENT_API = 'http://localhost:8080/segment/api';
const CHECKIN_API = 'http://localhost:8080/checkin/api';
const INSTRUCTOR_API = 'http://localhost:8080/instructor/api';
const USER_API = 'http://localhost:8080/user/api';
const FORMAT_API = 'http://localhost:8080/lessonformat/api';

const CACHED_COURSES_KEY = 'step_live_courses_cache_v1';

export function getCachedCourses() {
  try {
    const raw = localStorage.getItem(CACHED_COURSES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setCachedCourses(courses) {
  try {
    if (Array.isArray(courses) && courses.length > 0) {
      localStorage.setItem(CACHED_COURSES_KEY, JSON.stringify(courses));
    }
  } catch (err) { void err; }
}

function buildKeyPointsFromText(text) {
  const sentences = String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  return sentences.slice(0, 3).map((s) => ({
    summary: s,
    detail: null,
  }));
}

function resolveSegmentKeyPoints(rawKeyPoints, fallbackText) {
  if (Array.isArray(rawKeyPoints) && rawKeyPoints.length > 0) {
    const normalized = rawKeyPoints
      .map((kp) =>
        typeof kp === 'string'
          ? { summary: kp.trim(), detail: null }
          : {
              summary: String(kp?.summary || '').trim(),
              detail: String(kp?.detail || '').trim() || null,
            }
      )
      .filter((kp) => kp.summary.length > 0 || (kp.detail && kp.detail.length > 0));

    if (normalized.length > 0) {
      return normalized;
    }
  }

  return buildKeyPointsFromText(fallbackText);
}

function resolveSegmentFlashcards(rawFlashcards, title, conciseText, bodyText) {
  if (Array.isArray(rawFlashcards) && rawFlashcards.length > 0) {
    const normalized = rawFlashcards
      .map((card) => ({
        front: String(card?.front || '').trim(),
        back: String(card?.back || '').trim(),
      }))
      .filter((card) => card.front.length > 0 && card.back.length > 0);

    if (normalized.length > 0) {
      return normalized;
    }
  }

  return [
    {
      front: title,
      back: conciseText || bodyText,
    },
  ];
}

function mapCheckIn(q, fallbackTitle) {
  if (!q) {
    return {
      question: `What is the main takeaway from "${fallbackTitle}"?`,
      options: [
        `Understanding the core concept presented in ${fallbackTitle}`,
        'Skipping directly to the end without reviewing',
        'Ignoring key definitions and examples',
      ],
      correctIndex: 0,
      answerIndex: 0,
      explanation: `Correct: reviewing "${fallbackTitle}" reinforces the main concept.`,
    };
  }

  const options = [q.optionA, q.optionB, q.optionC, q.optionD].filter(Boolean);
  const matchIdx = options.findIndex(
    (opt) => opt.trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase()
  );
  const correctIndex = matchIdx >= 0 ? matchIdx : 0;

  return {
    id: q.id,
    question: q.questionText,
    options,
    correctIndex,
    answerIndex: correctIndex,
    explanation: q.explanation || `Correct answer: ${q.correctAnswer}.`,
  };
}

export async function fetchStudentCoursesFromBackend(signal) {
  const [coursesRes, lessonsRes, segmentsRes, checkInsRes, instructorsRes, usersRes, formatsRes] =
    await Promise.all([
      fetch(`${COURSE_API}/getAllCourses`, { signal }),
      fetch(`${LESSON_API}/getAllLessons`, { signal }),
      fetch(`${SEGMENT_API}/getAllSegments`, { signal }),
      fetch(`${CHECKIN_API}/getAllCheckIns`, { signal }),
      fetch(`${INSTRUCTOR_API}/getAllInstructors`, { signal }),
      fetch(`${USER_API}/getAllUsers`, { signal }),
      fetch(`${FORMAT_API}/getAllFormats`, { signal }).catch(() => ({ ok: false })),
    ]);

  if (!coursesRes.ok) {
    throw new Error('Failed to load courses from server.');
  }

  const courses = await coursesRes.json();
  const lessons = lessonsRes.ok ? await lessonsRes.json() : [];
  const segments = segmentsRes.ok ? await segmentsRes.json() : [];
  const checkIns = checkInsRes.ok ? await checkInsRes.json() : [];
  const instructors = instructorsRes.ok ? await instructorsRes.json() : [];
  const users = usersRes.ok ? await usersRes.json() : [];
  const formats = formatsRes.ok ? await formatsRes.json() : [];

  const transcriptByLesson = new Map();
  for (const fmt of Array.isArray(formats) ? formats : []) {
    if (
      fmt.lessonId &&
      fmt.content &&
      (fmt.formatKind === 'TRANSCRIPT' || !transcriptByLesson.has(fmt.lessonId))
    ) {
      transcriptByLesson.set(fmt.lessonId, fmt.content);
    }
  }

  const userMap = new Map(
    (Array.isArray(users) ? users : []).map((u) => [
      u.id,
      `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
    ])
  );

  const instructorNameMap = new Map();
  for (const [uid, fullName] of userMap.entries()) {
    instructorNameMap.set(uid, fullName);
  }
  for (const inst of Array.isArray(instructors) ? instructors : []) {
    if (inst.id && inst.userId && userMap.has(inst.userId)) {
      instructorNameMap.set(inst.id, userMap.get(inst.userId));
    }
  }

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

  const shaped = (Array.isArray(courses) ? courses : []).map((course) => {
    const rawLessons = lessonsByCourse.get(course.id) || [];
    const publishedLessons = rawLessons.filter(
      (l) => String(l.status || '').toUpperCase() === 'PUBLISHED'
    );
    const visibleLessons = publishedLessons.length > 0 ? publishedLessons : rawLessons;

    const mappedLessons = visibleLessons.map((lesson, lIdx) => {
      const rawSegs = (segmentsByLesson.get(lesson.id) || []).sort(
        (a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)
      );

      const isVideoLesson = String(lesson.sourceType || '').toUpperCase() === 'VIDEO';
      const rawSourceUrl = lesson.sourceUrl || '';
      const resolvedVideoUrl =
        rawSourceUrl.startsWith('http://') || rawSourceUrl.startsWith('https://')
          ? rawSourceUrl
          : rawSourceUrl.startsWith('/')
            ? `http://localhost:8080${rawSourceUrl}`
            : null;

      const mappedSegments = rawSegs.map((seg, sIdx) => {
        const rawText = String(seg.text || '').trim();
        const lines = rawText.split(/\n\n/);
        const hasRecapHeader = lines.length > 1 && lines[0].length <= 180;
        const conciseText = hasRecapHeader ? lines[0] : lines[0]?.slice(0, 180) || '';
        const bodyText = hasRecapHeader ? lines.slice(1).join('\n\n') : rawText;

        const firstSentence = bodyText.split(/(?<=[.!?])\s+/)[0]?.trim() || '';
        const snippet =
          firstSentence.length > 60
            ? `${firstSentence.slice(0, 57).trim()}...`
            : firstSentence;

        const title =
          hasRecapHeader && lines[0].length <= 70
            ? lines[0]
            : snippet || `Segment ${seg.orderIndex || sIdx + 1}`;

        return {
          id: seg.id,
          number: seg.orderIndex || sIdx + 1,
          title,
          durationMin: seg.estimatedMinutes || 2,
          wordCount: seg.wordCount || 250,
          startTime: seg.startTime ?? null,
          endTime: seg.endTime ?? null,
          formats: isVideoLesson
            ? ['Watch', 'Read', 'Listen']
            : ['Read', 'Listen', 'Watch'],
          keyPoints: resolveSegmentKeyPoints(seg.keyPoints, bodyText),
          flashcards: resolveSegmentFlashcards(
            seg.flashcards,
            title,
            conciseText,
            bodyText
          ),
          conciseText,
          text: bodyText,
          visualCaption: `Concept flow for ${title}.`,
          checkin: mapCheckIn(checkInBySegment.get(seg.id), title),
        };
      });

      const fullTranscript =
        transcriptByLesson.get(lesson.id) ||
        mappedSegments.map((s) => s.text).join('\n\n');

      return {
        id: lesson.id,
        number: lIdx + 1,
        title: lesson.title,
        status: lesson.status,
        sourceType: lesson.sourceType || 'PDF',
        videoUrl: resolvedVideoUrl,
        captionsVttUrl: `${SEGMENT_API}/lesson/${encodeURIComponent(lesson.id)}/captions.vtt`,
        fullTranscript,
        segments: mappedSegments,
      };
    });

    return {
      id: course.id,
      title: course.title,
      description: course.description || '',
      instructor:
        instructorNameMap.get(course.instructorId) || 'Assigned Instructor',
      lessons: mappedLessons,
      modules: mappedLessons,
    };
  });

  if (shaped.length > 0) {
    setCachedCourses(shaped);
  }

  return shaped;
}