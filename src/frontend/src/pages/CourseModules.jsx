import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COURSES, getModuleProgress, getStudentState } from '../context/studentStore';

export default function CourseModules() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [state] = useState(() => getStudentState());

  const course = COURSES.find((c) => c.id === courseId) || COURSES[0];

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to="/courses" className="student-back-link">
            ◂ Back to My Courses
          </Link>
          <span className="student-step-counter">
            {course.modules.length} {course.modules.length === 1 ? 'module' : 'modules'}
          </span>
        </div>

        <section className="student-section" aria-label={`${course.title} modules`}>
          <div className="student-course-list">
            {course.modules.map((mod) => {
              const { completedCount, totalCount, totalMin, percent } = getModuleProgress(
                mod,
                state.completedSegmentIds
              );

              const prerequisite = mod.lockedUntilModuleId
                ? course.modules.find((m) => m.id === mod.lockedUntilModuleId)
                : null;

              const isLocked = prerequisite
                ? getModuleProgress(prerequisite, state.completedSegmentIds).percent < 100
                : false;

              const buttonLabel =
                completedCount === 0
                  ? 'Start Module'
                  : completedCount < totalCount
                  ? 'Resume Module'
                  : 'Review Module';

              return (
                <article
                  key={mod.id}
                  className={`student-module-card ${
                    isLocked ? 'student-module-card--locked' : ''
                  }`}
                >
                  <div className="student-module-card__header">
                    <div>
                      <h2 className="student-course-row-card__title">{mod.title}</h2>
                      <p className="student-course-row-card__meta">
                        {totalCount} segments · ~{totalMin} min total
                      </p>
                    </div>

                    {isLocked ? (
                      <span className="student-static-tag">
                        Locked until Module {prerequisite.number} is complete
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={
                          completedCount > 0 && completedCount < totalCount
                            ? 'student-primary-btn student-primary-btn--sm'
                            : 'student-ghost-btn student-ghost-btn--sm'
                        }
                        onClick={() => navigate(`/courses/${course.id}/modules/${mod.id}`)}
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
                      aria-label={`${completedCount} of ${totalCount} complete in ${mod.title}`}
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
        </section>
      </main>
    </div>
  );
}