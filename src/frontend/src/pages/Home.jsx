import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { usePreferences } from '../context/usePreferences.js';
import {
  computeBadges,
  findCourseAndSegment,
  getActiveCourses,
  getCourseProgress,
  getStudentState,
  syncCoursesFromBackend,
  syncProgressFromBackend,
} from '../context/studentStore';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { uiPreferredFormat, updatePreferences, canEdit } = usePreferences();
  const [state, setState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const tasks = [
      syncCoursesFromBackend(controller.signal).then((loaded) => {
        if (!controller.signal.aborted) setCourses(loaded);
      }),
    ];

    if (user?.id && user?.isStudent) {
      tasks.push(
        syncProgressFromBackend(user.id, controller.signal).then(({ state: nextState }) => {
          if (!controller.signal.aborted) setState(nextState);
        })
      );
    }

    Promise.allSettled(tasks).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [user?.id, user?.isStudent]);

  const { course: activeCourse, segment: resumeSegment } = findCourseAndSegment(
    state?.resume?.segmentId,
    courses
  );

  const hasStarted =
    Boolean(resumeSegment) &&
    (Boolean(state?.resume?.segmentId) || state.completedSegmentIds.length > 0);

  const unlockedBadges = computeBadges(state, courses).filter((b) => b.unlocked).length;

  const handleFormatSelect = async (format) => {
    await updatePreferences({ preferredFormat: format });
    if (hasStarted && resumeSegment) {
      navigate(`/lessons/${resumeSegment.id}`);
    }
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <section className="student-continue-card" aria-labelledby="continue-heading">
          <div className="student-continue-card__body">
            <span id="continue-heading" className="student-eyebrow">
              {hasStarted ? 'Continue learning' : 'Get started'}
            </span>

            <h2 className="student-continue-card__title">
              {hasStarted ? resumeSegment.title : 'Start your first lesson'}
            </h2>

            <p className="student-continue-card__meta">
              {hasStarted && activeCourse
                ? `${activeCourse.title} · ${activeCourse.instructor} · ~${resumeSegment.durationMin} min`
                : 'Select your preferred learning format, then choose a course below to begin.'}
            </p>

            <div className="student-continue-card__actions">
              <div className="student-format-chips" role="group" aria-label="Preferred format">
                {['Read', 'Listen'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    disabled={!canEdit}
                    className={`student-chip-btn ${
                      uiPreferredFormat === fmt ? 'student-chip-btn--active' : ''
                    }`}
                    aria-pressed={uiPreferredFormat === fmt}
                    onClick={() => handleFormatSelect(fmt)}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              {hasStarted ? (
                <button
                  type="button"
                  className="student-primary-btn"
                  onClick={() => navigate(`/lessons/${resumeSegment.id}`)}
                >
                  ▶ Resume
                </button>
              ) : (
                <button
                  type="button"
                  className="student-primary-btn"
                  onClick={() => navigate('/courses')}
                >
                  Browse Courses ▸
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="student-streak-strip" aria-label="Study rhythm and effort summary">
          <div className="student-streak-strip__items">
            <span className="student-metric-item">
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`student-metric-icon ${
                  state.streakDays > 0 ? 'student-metric-icon--streak-active' : ''
                }`}
              >
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
              </svg>
              <span>
                {state.streakDays}-day streak{state.streakDays === 0 ? ' · Start today' : ''}
              </span>
            </span>

            <span className="student-divider" aria-hidden="true">|</span>

            <span className="student-metric-item">
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`student-metric-icon ${
                  unlockedBadges > 0 ? 'student-metric-icon--badge-active' : ''
                }`}
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{unlockedBadges} badges</span>
            </span>

            <span className="student-divider" aria-hidden="true">|</span>

            <span>Effort points: {state.effortPoints}</span>
          </div>
          <Link to="/progress" className="student-text-link">
            View progress details ▸
          </Link>
        </section>

        <section className="student-section" aria-labelledby="my-courses-heading">
          <div className="student-section__header">
            <h2 id="my-courses-heading" className="student-h2">
              My Courses
            </h2>
          </div>

          {loading && courses.length === 0 ? (
            <div className="student-empty-box" role="status">
              Loading your courses...
            </div>
          ) : courses.length === 0 ? (
            <div className="student-empty-box">
              No courses are available yet.
            </div>
          ) : (
            <div className="student-course-list">
              {courses.map((course) => {
                const { completedCount, totalCount, percent } = getCourseProgress(
                  course,
                  state.completedSegmentIds
                );

                return (
                  <button
                    key={course.id}
                    type="button"
                    className="student-course-row-card"
                    onClick={() => navigate(`/courses/${course.id}`)}
                  >
                    <div className="student-course-row-card__top">
                      <div className="student-course-row-card__title-group">
                        <span className="student-course-row-card__title">{course.title}</span>
                      </div>
                      <span className="student-chevron" aria-hidden="true">
                        ▸
                      </span>
                    </div>

                    <p className="student-course-row-card__meta">{course.instructor}</p>

                    <div className="student-course-row-card__progress">
                      <div
                        className="student-linear-bar"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={totalCount}
                        aria-valuenow={completedCount}
                        aria-label={`${completedCount} of ${totalCount} completed in ${course.title}`}
                      >
                        <div
                          className="student-linear-bar__fill"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="student-course-row-card__count">
                        {completedCount} of {totalCount} complete
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}