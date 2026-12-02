const API_BASE = 'http://localhost:8080';

async function readResponse(res) {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `Request failed: ${res.status}`);
  }
  return res.json();
}

async function getData(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  return readResponse(res);
}

function getLocalDay(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function getStudyStreak(progressRecords, now = new Date()) {
  const studyDays = new Set();
  const today = getLocalDay(now);

  for (const record of progressRecords) {
    if (!record.completedAt) continue;

    const studyDate = getLocalDay(record.completedAt);
    if (
      Number.isFinite(studyDate.getTime()) &&
      studyDate.getTime() <= today.getTime()
    ) {
      studyDays.add(studyDate.getTime());
    }
  }

  const currentDate = new Date(today);
  if (!studyDays.has(currentDate.getTime())) {
    currentDate.setDate(currentDate.getDate() - 1);
  }

  let currentStreak = 0;
  while (studyDays.has(currentDate.getTime())) {
    currentStreak++;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  const monday = new Date(today);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  const week = days.map((day, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);

    return {
      day,
      studied: studyDays.has(date.getTime()),
      upcoming: date.getTime() > today.getTime(),
    };
  });

  return { currentStreak, week };
}

function buildDashboard(studentId, courses, lessons, segments, progressRecords) {
  const completedSegmentIds = new Set(
    progressRecords.map((record) => record.segmentId)
  );

  const lessonCourseMap = new Map(
    lessons.map((lesson) => [lesson.id, lesson.courseId])
  );

  const courseProgress = courses.map((course) => ({
    id: course.id,
    title: course.title,
    description: course.description || '',
    completedSegments: 0,
    totalSegments: 0,
  }));

  const courseMap = new Map(
    courseProgress.map((course) => [course.id, course])
  );

  const countedSegments = new Set();

  for (const segment of segments) {
    if (countedSegments.has(segment.id)) continue;

    const courseId = lessonCourseMap.get(segment.lessonId);
    const course = courseMap.get(courseId);
    if (!course) continue;

    countedSegments.add(segment.id);
    course.totalSegments++;

    if (completedSegmentIds.has(segment.id)) {
      course.completedSegments++;
    }
  }

  const completedList = Array.from(completedSegmentIds);

  return {
    studentId,
    courses: courseProgress,
    completedSegmentIds: completedList,
    effortPoints: completedList.length * 10,
    streak: getStudyStreak(progressRecords),
  };
}

export async function loadProgressDashboard(userId, signal) {
  if (!userId) {
    throw new Error('User account not found.');
  }

  const student = await getData(
    `/api/students/user/${encodeURIComponent(userId)}`,
    signal
  );

  if (!student?.id || student.userId !== userId) {
    throw new Error('Student account not found.');
  }

  const [courses, lessons, segments, progressRecords] = await Promise.all([
    getData('/course/api/getAllCourses', signal),
    getData('/lesson/api/getAllLessons', signal),
    getData('/segment/api/getAllSegments', signal),
    getData(`/api/students/${encodeURIComponent(student.id)}/progress`, signal),
  ]);

  if (
    !Array.isArray(courses) ||
    !Array.isArray(lessons) ||
    !Array.isArray(segments) ||
    !Array.isArray(progressRecords)
  ) {
    throw new Error('Invalid dashboard data received.');
  }

  return buildDashboard(
    student.id,
    courses,
    lessons,
    segments,
    progressRecords
  );
}

export async function completeSegmentProgress(studentId, segmentId) {
  if (!studentId || !segmentId) return null;

  const res = await fetch(
    `${API_BASE}/api/students/${encodeURIComponent(studentId)}/progress/segments/${encodeURIComponent(segmentId)}`,
    { method: 'PUT' }
  );

  return readResponse(res);
}