import { completeSegmentProgress, loadProgressDashboard } from './progressApi.js';
import { fetchStudentCoursesFromBackend, getCachedCourses } from './coursesApi.js';

const STORAGE_KEY = 'step_student_state_v2';
const PREFS_KEY = 'step_display_prefs_v1';

export const COURSES = [];

const DEFAULT_STATE = {
  studentId: null,
  completedSegmentIds: [],
  streakDays: 0,
  effortPoints: 0,
  weeklyActivity: [false, false, false, false, false, false, false],
  resume: null,
  textScale: 1,
  highContrast: false,
  preferredFormat: 'Read',
};

export const DEFAULT_PREFS = {
  textScale: 1,
  highContrast: false,
  preferredFormat: 'Read',
};

function normalizeSpace(raw) {
  return String(raw || '')
    .replace(/\s+#{1,6}\s+/g, ' ')
    .replace(/^#{1,6}\s+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isBrokenString(str) {
  const cleaned = normalizeSpace(str);
  if (!cleaned) return true;
  if (/\.\.\.$/.test(cleaned)) return true;
  if (cleaned.length >= 120 && !/[.!?]["')\]]*$/.test(cleaned)) return true;
  return false;
}

function extractSentences(text) {
  const cleaned = normalizeSpace(text);
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+(?:[.!?]+|$)/g);
  return (matches || []).map((s) => s.trim()).filter(Boolean);
}

function extractShortTopic(text, fallback) {
  const cleaned = normalizeSpace(text).replace(/[.!?]+$/, '');
  if (!cleaned) return fallback;
  const words = cleaned.split(/\s+/).filter(Boolean);
  const stop = new Set([
    'when', 'we', 'say', 'the', 'of', 'a', 'an', 'and', 'or', 'to', 'in', 'is', 'are',
    'this', 'that', 'it', 'for', 'on', 'with', 'as', 'be', 'by', 'from', 'there', 'these',
  ]);
  const keywords = words.filter((w) => !stop.has(w.toLowerCase()));
  const chosen = keywords.length >= 2 ? keywords.slice(0, 4) : words.slice(0, 4);
  return chosen.join(' ') || fallback;
}

function buildFlashcardsForSegment(seg, cleanText) {
  const existing = Array.isArray(seg?.flashcards) ? seg.flashcards : [];
  const validExisting = existing
    .map((c) => ({
      front: normalizeSpace(c?.front),
      back: normalizeSpace(c?.back),
    }))
    .filter(
      (c) =>
        c.front &&
        c.back &&
        c.front.toLowerCase() !== c.back.toLowerCase() &&
        !c.back.toLowerCase().includes(c.front.toLowerCase().slice(0, 45)) &&
        !isBrokenString(c.front) &&
        !isBrokenString(c.back)
    );

  if (validExisting.length > 0) {
    return validExisting;
  }

  const sentences = extractSentences(cleanText);
  const keyPoints = Array.isArray(seg?.keyPoints) ? seg.keyPoints : [];
  const generated = [];
  const segLabel = `Segment ${seg?.number || 1}`;

  if (keyPoints.length > 0) {
    keyPoints.forEach((kp, idx) => {
      const summary = normalizeSpace(typeof kp === 'string' ? kp : kp?.summary);
      const detail = normalizeSpace(typeof kp === 'string' ? '' : kp?.detail);
      const sentence =
        sentences[idx] || sentences[idx % Math.max(1, sentences.length)] || '';
      const answer = !isBrokenString(detail)
        ? detail
        : !isBrokenString(sentence)
          ? sentence
          : !isBrokenString(summary)
            ? summary
            : '';

      if (!answer) return;

      const sourceForTopic = !isBrokenString(summary) ? summary : answer;
      const topic = extractShortTopic(sourceForTopic, `Concept ${idx + 1}`);
      const front = `What does ${segLabel} explain about ${topic}?`;

      if (front.toLowerCase() !== answer.toLowerCase()) {
        generated.push({ front, back: answer });
      }
    });
  }

  if (generated.length === 0 && sentences.length > 0) {
    sentences.slice(0, 3).forEach((sentence, idx) => {
      const next = sentences[idx + 1] || '';
      const answer =
        next && sentence.length < 110 ? `${sentence} ${next}`.trim() : sentence;
      const topic = extractShortTopic(sentence, `Idea ${idx + 1}`);
      const front = `What is covered about ${topic} in ${segLabel}?`;
      if (front.toLowerCase() !== answer.toLowerCase()) {
        generated.push({ front, back: answer });
      }
    });
  }

  if (generated.length === 0 && cleanText) {
    generated.push({
      front: `What are the key takeaways for ${segLabel}?`,
      back: cleanText,
    });
  }

  return generated;
}

function sanitizeSegment(seg) {
  if (!seg || typeof seg !== 'object') return seg;
  const cleanText = normalizeSpace(seg.text) || String(seg.text || '');

  let cleanConcise = normalizeSpace(seg.conciseText);
  if (cleanConcise && !/[.!?]["')\]]*$/.test(cleanConcise)) {
    const lastSpace = cleanConcise.lastIndexOf(' ');
    cleanConcise = `${lastSpace > 0 ? cleanConcise.slice(0, lastSpace).trim() : cleanConcise}.`;
  }

  let cleanTitle = normalizeSpace(seg.title);
  if (cleanTitle.endsWith('...') && !cleanTitle.endsWith('....')) {
    const words = cleanTitle.slice(0, -3).trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      cleanTitle = `${words.slice(0, -1).join(' ')}...`;
    }
  }

  const flashcards = buildFlashcardsForSegment(seg, cleanText);

  return {
    ...seg,
    title: cleanTitle || seg.title,
    text: cleanText,
    conciseText: cleanConcise || undefined,
    flashcards,
  };
}

function sanitizeCourses(coursesList) {
  if (!Array.isArray(coursesList)) return [];
  return coursesList.map((course) => {
    const listKey = Array.isArray(course.lessons)
      ? 'lessons'
      : Array.isArray(course.modules)
        ? 'modules'
        : null;
    if (!listKey) return course;

    return {
      ...course,
      [listKey]: course[listKey].map((lesson) => ({
        ...lesson,
        segments: Array.isArray(lesson.segments)
          ? lesson.segments.map(sanitizeSegment)
          : [],
      })),
    };
  });
}

export function getActiveCourses() {
  return sanitizeCourses(getCachedCourses() || []);
}

export async function syncCoursesFromBackend(signal) {
  const loaded = await fetchStudentCoursesFromBackend(signal);
  return sanitizeCourses(loaded);
}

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
  } catch {
    return `${STORAGE_KEY}_guest`;
  }
  return `${STORAGE_KEY}_guest`;
}

export function getDisplayPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveDisplayPrefs(nextPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
  } catch {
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
  if (!course) return [];
  const list = Array.isArray(course.lessons)
    ? course.lessons
    : Array.isArray(course.modules)
    ? course.modules
    : [];
  return list.flatMap((lesson) => lesson.segments || []);
}

export const getCourseSegments = getAllCourseSegments;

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
  } catch {
    return 'Student';
  }
  return 'Student';
}

export function getStudentState() {
  const key = getUserStateKey();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return { ...DEFAULT_STATE };
    }
    const parsed = { ...DEFAULT_STATE, ...JSON.parse(raw) };
    if (!Array.isArray(parsed.completedSegmentIds)) {
      parsed.completedSegmentIds = [];
    }
    return parsed;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveStudentState(nextState) {
  const key = getUserStateKey();
  try {
    localStorage.setItem(key, JSON.stringify(nextState));
  } catch {
    return nextState;
  }
  return nextState;
}

export function updateStudentState(updater) {
  const current = getStudentState();
  const updated = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  return saveStudentState(updated);
}

export function findCourseAndSegment(segmentId, coursesList = null) {
  const activeCourses = Array.isArray(coursesList)
    ? sanitizeCourses(coursesList)
    : getActiveCourses();

  if (segmentId) {
    for (const course of activeCourses) {
      const list = course.lessons || course.modules || [];
      for (const lesson of list) {
        const index = (lesson.segments || []).findIndex((seg) => seg.id === segmentId);
        if (index !== -1) {
          return {
            course,
            lesson,
            module: lesson,
            segment: lesson.segments[index],
            segmentIndex: index,
          };
        }
      }
    }
  }

  const fallbackCourse = activeCourses[0] || null;
  const fallbackList = fallbackCourse?.lessons || fallbackCourse?.modules || [];
  const fallbackLesson = fallbackList[0] || null;
  return {
    course: fallbackCourse,
    lesson: fallbackLesson,
    module: fallbackLesson,
    segment: fallbackLesson?.segments?.[0] || null,
    segmentIndex: 0,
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

export const getLessonProgress = getModuleProgress;

export function getCourseProgress(course, completedIds = []) {
  const segs = getAllCourseSegments(course);
  const totalCount = segs.length;
  const completedCount = segs.filter((s) => completedIds.includes(s.id)).length;
  const percent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent };
}

export function computeBadges(state = getStudentState(), coursesList = null) {
  const completedCount = Array.isArray(state?.completedSegmentIds)
    ? state.completedSegmentIds.length
    : 0;
  const streakDays = Number(state?.streakDays) || 0;

  const activeCourses = Array.isArray(coursesList)
    ? sanitizeCourses(coursesList)
    : getActiveCourses();
  const anyCourseComplete = activeCourses.some((course) => {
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
      unlocked: completedCount >= 1,
    },
    {
      id: 'three-day-rhythm',
      title: '3-Day Rhythm',
      description: 'Study across 3 consecutive days at a steady pace.',
      unlocked: streakDays >= 3,
    },
    {
      id: 'five-segment-focus',
      title: '5-Segment Focus',
      description: 'Complete 5 micro-lesson segments across your courses.',
      unlocked: completedCount >= 5,
    },
    {
      id: 'course-finisher',
      title: 'Course Finisher',
      description: 'Complete every segment in an enrolled course.',
      unlocked: anyCourseComplete,
    },
  ];
}

export async function syncProgressFromBackend(userId, signal) {
  const dashboard = await loadProgressDashboard(userId, signal);
  const weeklyActivity = dashboard.streak.week.map((item) => item.studied);
  const currentLocal = getStudentState();
  const mergedCompletedIds = Array.from(
    new Set([
      ...(currentLocal.completedSegmentIds || []),
      ...(dashboard.completedSegmentIds || []),
    ])
  );

  const syncedState = updateStudentState((prev) => ({
    ...prev,
    studentId: dashboard.studentId,
    completedSegmentIds: mergedCompletedIds,
    streakDays: dashboard.streak.currentStreak,
    effortPoints: Math.max(dashboard.effortPoints, mergedCompletedIds.length * 10),
    weeklyActivity,
  }));

  return { dashboard, state: syncedState };
}

export async function recordSegmentCompletion(userId, segmentId) {
  const current = getStudentState();
  const optimisticIds = Array.from(
    new Set([...(current.completedSegmentIds || []), segmentId])
  );

  updateStudentState((prev) => ({
    ...prev,
    completedSegmentIds: optimisticIds,
    effortPoints: Math.max(prev.effortPoints, optimisticIds.length * 10),
  }));

  try {
    let studentId = getStudentState().studentId;
    if (!studentId && userId) {
      const { dashboard } = await syncProgressFromBackend(userId);
      studentId = dashboard.studentId;
    }
    if (!studentId || !segmentId) {
      return { state: getStudentState() };
    }

    await completeSegmentProgress(studentId, segmentId);
    if (userId) {
      return await syncProgressFromBackend(userId);
    }
    return { state: getStudentState() };
  } catch {
    return { state: getStudentState() };
  }
}