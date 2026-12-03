import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  getInstructorCourses,
  syncInstructorCoursesFromBackend,
} from '../context/instructorStore';
import '../styles/instructor.css';

function InstructorDashboardContent({ userId }) {
  const navigate = useNavigate();
  const [courses, setCourses] = useState(() => getInstructorCourses());
  const [loading, setLoading] = useState(() => getInstructorCourses().length === 0);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    syncInstructorCoursesFromBackend(userId, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setCourses(loaded);
          setError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Could not load assigned courses from server.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [userId]);

  const primaryCourse = courses[0];

  const dropOffHighlight = useMemo(() => {
    const lessons = primaryCourse?.lessons || primaryCourse?.modules || [];
    if (!lessons?.[0]?.segments?.length) return null;
    const segs = lessons[0].segments;
    let maxDrop = -1;
    let flagged = segs[0];
    for (let i = 1; i < segs.length; i += 1) {
      const drop = segs[i - 1].completionRate - segs[i].completionRate;
      if (drop > maxDrop) {
        maxDrop = drop;
        flagged = segs[i];
      }
    }
    return flagged;
  }, [primaryCourse]);

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <section className="student-section" aria-labelledby="my-courses-heading">
          <div className="student-section__header">
            <h2 id="my-courses-heading" className="student-h2">
              Assigned Courses
            </h2>
            {primaryCourse && (
              <button
                type="button"
                className="student-primary-btn student-primary-btn--sm"
                onClick={() => navigate(`/instructor/courses/${primaryCourse.id}/upload`)}
              >
                + Upload Lesson
              </button>
            )}
          </div>

          {loading && (
            <div className="student-empty-box" role="status">
              Loading your assigned courses...
            </div>
          )}

          {error && (
            <div className="student-empty-box" role="alert">
              {error}
            </div>
          )}

          {!loading && !error && courses.length === 0 ? (
            <div className="student-empty-box">
              <p>No courses are assigned yet.</p>
            </div>
          ) : (
            <div className="student-course-grid">
              {courses.map((course, idx) => {
                const lessons = course.lessons || course.modules || [];
                const totalLessons = lessons.length;
                const totalSegments = lessons.reduce(
                  (sum, m) => sum + (m.segments?.length || 0),
                  0
                );

                return (
                  <button
                    key={course.id}
                    type="button"
                    className={`student-subject-card student-subject-card--tone-${(idx % 3) + 1}`}
                    onClick={() => navigate(`/instructor/courses/${course.id}`)}
                  >
                    <div className="student-subject-card__banner">
                      <span className="student-subject-card__pill">
                        {totalLessons} {totalLessons === 1 ? 'Lesson' : 'Lessons'}
                      </span>
                      <span className="student-subject-card__percent">
                        {totalSegments} segments
                      </span>
                    </div>

                    <div className="student-subject-card__body">
                      <span className="student-subject-card__title">{course.title}</span>
                      <span className="student-subject-card__instructor">
                        {course.description || `${totalSegments} micro-segments ready`}
                      </span>
                    </div>

                    <div className="student-subject-card__footer">
                      <div className="student-subject-card__status">
                        <span>Manage lessons &amp; uploads</span>
                        <span className="student-subject-card__cta">Open ▸</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {primaryCourse && (
          <section className="student-section" aria-labelledby="quick-stats-heading">
            <h2 id="quick-stats-heading" className="student-h2">
              Quick Stats
            </h2>

            <div className="student-streak-strip">
              <div className="student-streak-strip__items">
                <span>Assigned courses: {courses.length}</span>
                <span className="student-divider" aria-hidden="true">|</span>
                <span>
                  Focus check:{' '}
                  {dropOffHighlight
                    ? `Segment ${dropOffHighlight.number} (${dropOffHighlight.title})`
                    : 'All segments active'}
                </span>
              </div>

              <button
                type="button"
                className="student-text-link"
                onClick={() => navigate(`/instructor/analytics/${primaryCourse.id}`)}
              >
                View Drop-Off Dashboard ▸
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function InstructorDashboard() {
  const { user } = useAuth();
  return <InstructorDashboardContent key={user?.id || 'anon'} userId={user?.id} />;
}