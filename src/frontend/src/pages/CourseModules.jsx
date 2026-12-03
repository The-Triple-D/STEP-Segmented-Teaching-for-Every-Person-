import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  getActiveCourses,
  getModuleProgress,
  getStudentState,
  syncCoursesFromBackend,
  syncProgressFromBackend,
} from '../context/studentStore';

export default function CourseModules() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [state, setState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());
  const [loading, setLoading] = useState(() => getActiveCourses().length === 0);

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

  const course = courses.find((c) => c.id === courseId);
  const lessons = course?.lessons || course?.modules || [];

  if (loading && !course) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box" role="status">
            Loading course lessons...
          </div>
        </main>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-breadcrumb-bar">
            <Link to="/courses" className="student-back-link">
              ◂ Back to My Courses
            </Link>
          </div>
          <div className="student-empty-box">
            No course found.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to="/courses" className="student-back-link">
            ◂ Back to My Courses
          </Link>
          <span className="student-step-counter">
            {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
          </span>
        </div>

        <section className="student-section" aria-label={`${course.title} lessons`}>
          {lessons.length === 0 ? (
            <div className="student-empty-box">
              No lessons have been published for this course yet.
            </div>
          ) : (
            <div className="student-course-list">
              {lessons.map((lesson) => {
                const { completedCount, totalCount, totalMin, percent } = getModuleProgress(
                  lesson,
                  state.completedSegmentIds
                );

                const prerequisite = lesson.lockedUntilModuleId
                  ? lessons.find((m) => m.id === lesson.lockedUntilModuleId)
                  : null;

                const isLocked = prerequisite
                  ? getModuleProgress(prerequisite, state.completedSegmentIds).percent < 100
                  : false;

                const buttonLabel =
                  completedCount === 0
                    ? 'Start Lesson'
                    : completedCount < totalCount
                    ? 'Resume Lesson'
                    : 'Review Lesson';

                return (
                  <article
                    key={lesson.id}
                    className={`student-module-card ${
                      isLocked ? 'student-module-card--locked' : ''
                    }`}
                  >
                    <div className="student-module-card__header">
                      <div>
                        <h2 className="student-course-row-card__title">{lesson.title}</h2>
                        <p className="student-course-row-card__meta">
                          {totalCount} segments · ~{totalMin} min total
                        </p>
                      </div>

                      {isLocked ? (
                        <span className="student-static-tag">
                          Locked until Lesson {prerequisite.number} is complete
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={
                            completedCount > 0 && completedCount < totalCount
                              ? 'student-primary-btn student-primary-btn--sm'
                              : 'student-ghost-btn student-ghost-btn--sm'
                          }
                          onClick={() => navigate(`/courses/${course.id}/modules/${lesson.id}`)}
                        >
                          {buttonLabel} ▸
                        </button>
                      )}
                    </div>

                    <div className="student-course-row-card__progress">
                      <div
                        className="student-linear-bar"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={totalCount}
                        aria-valuenow={completedCount}
                        aria-label={`${completedCount} of ${totalCount} complete in ${lesson.title}`}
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
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}