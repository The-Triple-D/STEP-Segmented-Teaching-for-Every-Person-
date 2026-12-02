import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  countWords,
  estimateMinutes,
  getInstructorCourses,
  syncInstructorCoursesFromBackend,
} from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorCourseModules() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [courses, setCourses] = useState(() => getInstructorCourses());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    syncInstructorCoursesFromBackend(user?.id, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setCourses(loaded);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user?.id]);

  const course = courses.find((c) => c.id === courseId) || courses[0];
  const lessons = course?.lessons || course?.modules || [];

  const getStatusMeta = (status) => {
    if (status === 'published') {
      return {
        label: 'Published',
        pillClass: 'student-status-pill student-status-pill--done',
        nodeClass: 'student-roadmap__node student-roadmap__node--done',
        buttonLabel: 'Edit',
      };
    }
    if (status === 'needs-review') {
      return {
        label: 'Needs Review',
        pillClass: 'student-status-pill inst-status-pill--warn',
        nodeClass: 'student-roadmap__node student-roadmap__node--active',
        buttonLabel: 'Review & Edit',
      };
    }
    return {
      label: 'Draft',
      pillClass: 'student-status-pill',
      nodeClass: 'student-roadmap__node',
      buttonLabel: 'Edit',
    };
  };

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
          <div className="student-empty-box">
            <p>Course not found.</p>
            <Link to="/instructor/dashboard" className="student-back-link">
              ◂ Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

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

        <div className="student-section__header">
          <h1 className="student-h2">{course.title} — Lessons</h1>
        </div>

        {lessons.length === 0 ? (
          <div className="student-empty-box">
            <p>No lessons have been uploaded to this course yet.</p>
          </div>
        ) : (
          <section className="student-roadmap" aria-label={`${course.title} lessons`}>
            {lessons.map((lesson, idx) => {
              const meta = getStatusMeta(lesson.status);
              const isLast = idx === lessons.length - 1;
              const totalWords = (lesson.segments || []).reduce(
                (sum, s) => sum + countWords(s.text),
                0
              );
              const totalMin = estimateMinutes(totalWords);
              const stepNum = String(lesson.number || idx + 1).padStart(2, '0');

              return (
                <div key={lesson.id} className="student-roadmap__step">
                  <div className="student-roadmap__rail" aria-hidden="true">
                    <span className={meta.nodeClass}>
                      {lesson.status === 'published' ? '✓' : stepNum}
                    </span>
                    {!isLast && (
                      <span
                        className={`student-roadmap__line ${
                          lesson.status === 'published' ? 'student-roadmap__line--done' : ''
                        }`}
                      />
                    )}
                  </div>

                  <article
                    className={`student-roadmap__card ${
                      lesson.status === 'needs-review' ? 'student-roadmap__card--active' : ''
                    }`}
                  >
                    <div className="student-roadmap__card-top">
                      <div className="student-roadmap__info">
                        <div className="student-roadmap__badges">
                          <span className={meta.pillClass}>{meta.label}</span>
                          <span className="student-roadmap__duration">
                            {(lesson.segments || []).length} segments · ~{totalMin} min total
                          </span>
                        </div>

                        <h2 className="student-roadmap__title">{lesson.title}</h2>
                        {lesson.sourceName && (
                          <span className="student-course-row-card__meta">
                            Source: {lesson.sourceName}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className={
                          lesson.status === 'needs-review'
                            ? 'student-primary-btn student-primary-btn--sm'
                            : 'student-ghost-btn student-ghost-btn--sm'
                        }
                        onClick={() =>
                          navigate(`/instructor/courses/${course.id}/modules/${lesson.id}/edit`)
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
        )}
      </main>
    </div>
  );
}