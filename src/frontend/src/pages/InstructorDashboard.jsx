import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInstructorCourses } from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorDashboard() {
  const navigate = useNavigate();
  const [courses] = useState(() => getInstructorCourses());

  const primaryCourse = courses[0];

  const dropOffHighlight = useMemo(() => {
    if (!primaryCourse?.modules?.[0]?.segments?.length) return null;
    const segs = primaryCourse.modules[0].segments;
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
        {/* My Courses */}
        <section className="student-section" aria-labelledby="my-courses-heading">
          <div className="student-section__header">
            <h2 id="my-courses-heading" className="student-h2">
              My Courses
            </h2>
            <button
              type="button"
              className="student-primary-btn student-primary-btn--sm"
              onClick={() => navigate(`/instructor/courses/${primaryCourse.id}/upload`)}
            >
              + Upload New Content
            </button>
          </div>

          <div className="student-course-grid">
            {courses.map((course, idx) => {
              const totalModules = course.modules.length;
              const totalSegments = course.modules.reduce(
                (sum, m) => sum + m.segments.length,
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
                      {totalModules} {totalModules === 1 ? 'Module' : 'Modules'}
                    </span>
                    <span className="student-subject-card__percent">
                      {course.studentCount} students
                    </span>
                  </div>

                  <div className="student-subject-card__body">
                    <span className="student-subject-card__title">{course.title}</span>
                    <span className="student-subject-card__instructor">
                      {totalSegments} micro-segments · {course.avgCompletion}% avg completion
                    </span>
                  </div>

                  <div className="student-subject-card__footer">
                    <div className="student-subject-card__status">
                      <span>Manage modules &amp; uploads</span>
                      <span className="student-subject-card__cta">Open ▸</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Stats */}
        <section className="student-section" aria-labelledby="quick-stats-heading">
          <h2 id="quick-stats-heading" className="student-h2">
            Quick Stats
          </h2>

          <div className="student-streak-strip">
            <div className="student-streak-strip__items">
              <span>Avg completion: {primaryCourse?.avgCompletion ?? 67}%</span>
              <span className="student-divider" aria-hidden="true">|</span>
              <span>
                Biggest drop-off:{' '}
                {dropOffHighlight
                  ? `Segment ${dropOffHighlight.number} (${dropOffHighlight.title})`
                  : 'None'}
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
      </main>
    </div>
  );
}