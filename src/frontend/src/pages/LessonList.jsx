import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COURSES, getModuleProgress, getStudentState } from '../context/studentStore';

export default function LessonList() {
  const { courseId, moduleId } = useParams();
  const navigate = useNavigate();
  const [state] = useState(() => getStudentState());

  const course = COURSES.find((c) => c.id === courseId) || COURSES[0];
  const currentModule =
    course.modules.find((m) => m.id === moduleId) || course.modules[0];

  const { completedCount, totalCount, nextSegment } = getModuleProgress(
    currentModule,
    state.completedSegmentIds
  );

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to={`/courses/${course.id}`} className="student-back-link">
            ◂ Back to Course Modules
          </Link>

            <span>{currentModule.title}</span>

        </div>

        <section className="student-ribbon-box" aria-label="Module segment progress">
          <div className="student-ribbon" role="list">
            {currentModule.segments.map((seg) => {
              const done = state.completedSegmentIds.includes(seg.id);
              const isNext = !done && seg.id === nextSegment?.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  role="listitem"
                  className={`student-ribbon__chip ${
                    done
                      ? 'student-ribbon__chip--done'
                      : isNext
                      ? 'student-ribbon__chip--current'
                      : ''
                  }`}
                  aria-label={`Segment ${seg.number}: ${seg.title} (${
                    done ? 'Completed' : isNext ? 'Up next' : 'Not started'
                  })`}
                  onClick={() => navigate(`/lessons/${seg.id}`)}
                >
                  {done ? '✓' : seg.number}
                </button>
              );
            })}
          </div>
          <div className="student-ribbon-box__hint">
            {completedCount} of {totalCount} segments complete
          </div>
        </section>

        <section className="student-segment-list" aria-label="Module segments">
          {currentModule.segments.map((seg) => {
            const done = state.completedSegmentIds.includes(seg.id);
            const isNext = !done && seg.id === nextSegment?.id;

            return (
              <article
                key={seg.id}
                className={`student-segment-row ${
                  isNext ? 'student-segment-row--current' : ''
                }`}
              >
                <div
                  className="student-segment-row__header"
                  onClick={() => navigate(`/lessons/${seg.id}`)}
                >
                  <div className="student-segment-row__left">
                    <span
                      className={`student-segment-badge ${
                        done
                          ? 'student-segment-badge--done'
                          : isNext
                          ? 'student-segment-badge--current'
                          : ''
                      }`}
                      aria-hidden="true"
                    >
                      {done ? '✓' : seg.number}
                    </span>

                    <div>
                      <div className="student-segment-row__title">{seg.title}</div>
                      <div className="student-segment-row__meta">
                        ~{seg.durationMin} min · {done ? 'Completed' : isNext ? 'Up next' : 'Ready'}
                      </div>
                    </div>
                  </div>

                  <div
                    className="student-segment-row__right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className={
                        isNext
                          ? 'student-primary-btn student-primary-btn--sm'
                          : 'student-ghost-btn student-ghost-btn--sm'
                      }
                      onClick={() => navigate(`/lessons/${seg.id}`)}
                    >
                      {done ? 'Review' : isNext ? 'Resume' : 'Start'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}