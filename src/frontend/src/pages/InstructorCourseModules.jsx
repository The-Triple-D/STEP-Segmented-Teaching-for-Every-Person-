import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  countWords,
  estimateMinutes,
  getInstructorCourses
} from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorCourseModules() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [courses] = useState(() => getInstructorCourses());

  const course = courses.find((c) => c.id === courseId) || courses[0];

  const getStatusMeta = (status) => {
    if (status === 'published') {
      return {
        label: 'Published',
        pillClass: 'student-status-pill student-status-pill--done',
        nodeClass: 'student-roadmap__node student-roadmap__node--done',
        buttonLabel: 'Edit'
      };
    }
    if (status === 'needs-review') {
      return {
        label: 'Needs Review',
        pillClass: 'student-status-pill inst-status-pill--warn',
        nodeClass: 'student-roadmap__node student-roadmap__node--active',
        buttonLabel: 'Review & Edit'
      };
    }
    return {
      label: 'Draft',
      pillClass: 'student-status-pill',
      nodeClass: 'student-roadmap__node',
      buttonLabel: 'Edit'
    };
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to="/instructor/dashboard" className="student-back-link">
            ◂ Back to Dashboard
          </Link>

          <button
            type="button"
            className="student-primary-btn"
            onClick={() => navigate(`/instructor/courses/${course.id}/upload`)}
          >
            + Upload New Content
          </button>
        </div>

        <section className="student-roadmap" aria-label={`${course.title} modules`}>
          {course.modules.map((mod, idx) => {
            const meta = getStatusMeta(mod.status);
            const isLast = idx === course.modules.length - 1;
            const totalWords = mod.segments.reduce(
              (sum, s) => sum + countWords(s.text),
              0
            );
            const totalMin = estimateMinutes(totalWords);
            const stepNum = String(mod.number).padStart(2, '0');

            return (
              <div key={mod.id} className="student-roadmap__step">
                <div className="student-roadmap__rail" aria-hidden="true">
                  <span className={meta.nodeClass}>
                    {mod.status === 'published' ? '✓' : stepNum}
                  </span>
                  {!isLast && (
                    <span
                      className={`student-roadmap__line ${
                        mod.status === 'published' ? 'student-roadmap__line--done' : ''
                      }`}
                    />
                  )}
                </div>

                <article
                  className={`student-roadmap__card ${
                    mod.status === 'needs-review' ? 'student-roadmap__card--active' : ''
                  }`}
                >
                  <div className="student-roadmap__card-top">
                    <div className="student-roadmap__info">
                      <div className="student-roadmap__badges">
                        <span className={meta.pillClass}>{meta.label}</span>
                        <span className="student-roadmap__duration">
                          {mod.segments.length} segments · ~{totalMin} min total
                        </span>
                      </div>

                      <h2 className="student-roadmap__title">{mod.title}</h2>
                      {mod.sourceName && (
                        <span className="student-course-row-card__meta">
                          Source: {mod.sourceName}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      className={
                        mod.status === 'needs-review'
                          ? 'student-primary-btn student-primary-btn--sm'
                          : 'student-ghost-btn student-ghost-btn--sm'
                      }
                      onClick={() =>
                        navigate(`/instructor/courses/${course.id}/modules/${mod.id}/edit`)
                      }
                    >
                      {meta.buttonLabel} ▸
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}