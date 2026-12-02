import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getInstructorCourses } from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorDropOff() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [courses] = useState(() => getInstructorCourses());
  const course = courses.find((c) => c.id === courseId) || courses[0];

  if (!course) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box">
            <p>No courses available for analytics yet.</p>
          </div>
        </main>
      </div>
    );
  }

  const lessons = course.lessons || course.modules || [];
  const publishedLessons = lessons.filter((m) => m.status === 'published');
  const activeLesson = publishedLessons[0] || lessons[0];

  const largestDrop = useMemo(() => {
    const segs = activeLesson?.segments || [];
    if (segs.length < 2) return null;
    let maxDiff = -1;
    let flagged = null;
    for (let i = 1; i < segs.length; i += 1) {
      const diff = segs[i - 1].completionRate - segs[i].completionRate;
      if (diff > maxDiff) {
        maxDiff = diff;
        flagged = segs[i];
      }
    }
    return flagged;
  }, [activeLesson]);

  const handleExportCsv = () => {
    const header = 'Segment Number,Title,Completion Rate (%),Students Completed\n';
    const rows = (activeLesson?.segments || [])
      .map(
        (seg) =>
          `${seg.number},"${seg.title.replace(/"/g, '""')}",${seg.completionRate},${seg.studentsCompleted}`
      )
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${course.id}-${activeLesson?.id || 'lesson'}-dropoff.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="inst-course-switcher">
          <label htmlFor="funnel-course-select" className="student-step-counter">
            Course:
          </label>
          <select
            id="funnel-course-select"
            className="student-search-input student-search-input--sm"
            value={course.id}
            onChange={(e) => navigate(`/instructor/analytics/${e.target.value}`)}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <section className="inst-funnel-card" aria-labelledby="funnel-heading">
          <div>
            <span className="student-eyebrow">{activeLesson?.title || 'No lessons yet'}</span>
            <h2 id="funnel-heading" className="student-h2">
              Segment Completion Funnel — {course.title}
            </h2>
          </div>

          <div className="inst-funnel-list">
            {(activeLesson?.segments || []).map((seg) => {
              const isFlagged = largestDrop && seg.id === largestDrop.id;
              return (
                <div key={seg.id} className="inst-funnel-row">
                  <div className="inst-funnel-row__label">
                    Segment {seg.number}
                    <span className="inst-funnel-row__sub">{seg.title}</span>
                  </div>

                  <div
                    className="inst-funnel-bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={seg.completionRate}
                    aria-label={`Segment ${seg.number}: ${seg.completionRate}% completion`}
                  >
                    <div
                      className={`inst-funnel-bar__fill ${
                        isFlagged ? 'inst-funnel-bar__fill--warn' : ''
                      }`}
                      style={{ width: `${seg.completionRate}%` }}
                    />
                  </div>

                  <div className="inst-funnel-row__metric">
                    <span>
                      {seg.completionRate}% ({seg.studentsCompleted})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div>
          <button
            type="button"
            className="student-ghost-btn"
            onClick={handleExportCsv}
          >
            Export CSV
          </button>
        </div>
      </main>
    </div>
  );
}