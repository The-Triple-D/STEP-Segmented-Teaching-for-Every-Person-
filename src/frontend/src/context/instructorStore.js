import {
  countWords,
  estimateMinutes,
  fetchInstructorCoursesFromBackend,
  saveLessonEditsToBackend,
} from './instructorApi.js';

const INSTRUCTOR_STORAGE_KEY = 'step_instructor_state_v2';

export { countWords, estimateMinutes };

const INITIAL_INSTRUCTOR_COURSES = [];

function deriveSegmentTitle(text, index) {
  const firstLine = String(text || '')
    .split(/\r?\n/)[0]
    .replace(/\s+/g, ' ')
    .trim();

  if (!firstLine) {
    return `Part ${index + 1}`;
  }

  const firstSentence = (firstLine.match(/^[^.!?]+/)?.[0] || firstLine).trim();
  if (firstSentence.length <= 48) {
    return firstSentence;
  }

  const cut = firstSentence.slice(0, 48);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function normalizeSegmentTitle(seg, index) {
  const number = seg?.number ?? index + 1;
  const rawTitle = String(seg?.title || '').trim();
  const isGeneric =
    !rawTitle || rawTitle.toLowerCase() === `segment ${number}`.toLowerCase();

  return {
    ...seg,
    number,
    title: isGeneric ? deriveSegmentTitle(seg?.text, index) : rawTitle,
  };
}

function normalizeCourses(courses) {
  if (!Array.isArray(courses)) return INITIAL_INSTRUCTOR_COURSES;

  return courses.map((course) => {
    const rawLessons = course?.lessons || course?.modules || [];
    const normalizedLessons = rawLessons.map((lesson) => {
      const normalizedSegments = (lesson?.segments || []).map((seg, idx) =>
        normalizeSegmentTitle(seg, idx)
      );
      return {
        ...lesson,
        segments: normalizedSegments,
      };
    });

    return {
      ...course,
      lessons: normalizedLessons,
      modules: normalizedLessons,
    };
  });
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
    allPassed: captionsPresent && altTextAdded && questionAdded,
  };
}

export function getInstructorCourses() {
  try {
    const raw = localStorage.getItem(INSTRUCTOR_STORAGE_KEY);
    if (!raw) return INITIAL_INSTRUCTOR_COURSES;
    const parsed = JSON.parse(raw);
    return normalizeCourses(parsed);
  } catch {
    return INITIAL_INSTRUCTOR_COURSES;
  }
}

export function saveInstructorCourses(courses) {
  const normalized = normalizeCourses(courses);
  try {
    localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    return normalized;
  }
  return normalized;
}

export async function syncInstructorCoursesFromBackend(userId, signal) {
  const courses = await fetchInstructorCoursesFromBackend(userId, signal);
  return saveInstructorCourses(courses);
}

export function findCourseAndLesson(courseId, lessonId) {
  const courses = getInstructorCourses();
  const course = courses.find((c) => c.id === courseId) || courses[0] || null;
  const list = course?.lessons || course?.modules || [];
  const lesson = list.find((m) => m.id === lessonId) || list[0] || null;
  return { course, lesson, module: lesson };
}

export const findCourseAndModule = findCourseAndLesson;

export async function updateLessonSegments(courseId, lessonId, nextSegments, nextStatus) {
  const courses = getInstructorCourses();
  let targetLesson = null;
  const normalizedSegments = (nextSegments || []).map((seg, idx) =>
    normalizeSegmentTitle(seg, idx)
  );

  const nextCourses = courses.map((course) => {
    if (course.id !== courseId) return course;
    const list = course.lessons || course.modules || [];
    const updatedList = list.map((mod) => {
      if (mod.id !== lessonId) return mod;
      targetLesson = {
        ...mod,
        segments: normalizedSegments,
        status: nextStatus || mod.status,
      };
      return targetLesson;
    });
    return {
      ...course,
      lessons: updatedList,
      modules: updatedList,
    };
  });

  saveInstructorCourses(nextCourses);

  if (targetLesson) {
    await saveLessonEditsToBackend(
      targetLesson,
      normalizedSegments,
      nextStatus || targetLesson.status
    );
  }

  return nextCourses;
}

export const updateModuleSegments = updateLessonSegments;