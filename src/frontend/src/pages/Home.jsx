import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  COURSES,
  computeBadges,
  findCourseAndSegment,
  getCourseProgress,
  getDisplayPrefs,
  getStudentState,
  updateDisplayPrefs
} from '../context/studentStore';

export default function Home() {
  const navigate = useNavigate();
  const [state] = useState(() => getStudentState());
  const [prefs, setPrefs] = useState(() => getDisplayPrefs());

  const hasStarted =
    Boolean(state?.resume?.segmentId) || state.completedSegmentIds.length > 0;

  const { course: activeCourse, segment: resumeSegment } = findCourseAndSegment(
    state?.resume?.segmentId
  );
  const unlockedBadges = computeBadges(state).filter((b) => b.unlocked).length;

  const handleFormatSelect = (format) => {
    const updated = updateDisplayPrefs({ preferredFormat: format });
    setPrefs(updated);
    if (hasStarted) {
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
              {hasStarted
                ? `${activeCourse.title} · ${activeCourse.instructor} · ~${resumeSegment.durationMin} min`
                : 'Select your preferred learning format, then choose a course below to begin.'}
            </p>

            <div className="student-continue-card__actions">
              <div className="student-format-chips" role="group" aria-label="Preferred format">
                {['Read', 'Listen', 'Visual'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    className={`student-chip-btn ${
                      prefs.preferredFormat === fmt ? 'student-chip-btn--active' : ''
                    }`}
                    aria-pressed={prefs.preferredFormat === fmt}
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
            <span>
              🔥 {state.streakDays}-day streak{state.streakDays === 0 ? ' · Start today' : ''}
            </span>
            <span className="student-divider" aria-hidden="true">|</span>
            <span>⭐ {unlockedBadges} badges</span>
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

          <div className="student-course-list">
            {COURSES.map((course) => {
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
        </section>
      </main>
    </div>
  );
}