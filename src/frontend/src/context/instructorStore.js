import {
  countWords,
  estimateMinutes,
  fetchInstructorCoursesFromBackend,
  saveLessonEditsToBackend,
} from './instructorApi.js';

const INSTRUCTOR_STORAGE_KEY = 'step_instructor_state_v2';

export { countWords, estimateMinutes };

const INITIAL_INSTRUCTOR_COURSES = [];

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
    return Array.isArray(parsed) ? parsed : INITIAL_INSTRUCTOR_COURSES;
  } catch {
    return INITIAL_INSTRUCTOR_COURSES;
  }
}

export function saveInstructorCourses(courses) {
  try {
    localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(courses));
  } catch {
    return courses;
  }
  return courses;
}

export async function syncInstructorCoursesFromBackend(userId, signal) {
  const courses = await fetchInstructorCoursesFromBackend(userId, signal);
  saveInstructorCourses(courses);
  return courses;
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

  const nextCourses = courses.map((course) => {
    if (course.id !== courseId) return course;
    const list = course.lessons || course.modules || [];
    const updatedList = list.map((mod) => {
      if (mod.id !== lessonId) return mod;
      targetLesson = {
        ...mod,
        segments: nextSegments,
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
    await saveLessonEditsToBackend(targetLesson, nextSegments, nextStatus || targetLesson.status);
  }

  return nextCourses;
}

export const updateModuleSegments = updateLessonSegments;