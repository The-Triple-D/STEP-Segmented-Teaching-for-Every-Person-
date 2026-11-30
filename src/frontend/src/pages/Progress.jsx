import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  COURSES,
  computeBadges,
  getCourseProgress,
  getStudentState
} from '../context/studentStore';

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function BadgeIcon({ id }) {
  switch (id) {
    case 'first-step':
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 19V5l12 4-12 4" />
          <path d="M5 19h4" />
        </svg>
      );
    case 'three-day-rhythm':
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 14c2.5-3 4.5-3 7 0s4.5 3 7 0 4-3 4-3" />
          <path d="M3 9c2.5-3 4.5-3 7 0s4.5 3 7 0 4-3 4-3" />
          <path d="M3 19c2.5-3 4.5-3 7 0s4.5 3 7 0 4-3 4-3" />
        </svg>
      );
    case 'five-segment-focus':
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 3 21 8.5 12 14 3 8.5 12 3" />
          <polyline points="3 13.5 12 19 21 13.5" />
        </svg>
      );
    case 'course-finisher':
    default:
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="9" r="5.5" />
          <path d="M8.5 13.8 7 21l5-2.6L17 21l-1.5-7.2" />
        </svg>
      );
  }
}

export default function Progress() {
  const navigate = useNavigate();
  const [state] = useState(() => getStudentState());

  const badges = computeBadges(state);
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalCompleted = state.completedSegmentIds.length;

  const totalSegments = COURSES.reduce(
    (sum, course) => sum + getCourseProgress(course, state.completedSegmentIds).totalCount,
    0
  );

  const highestCoursePercent = COURSES.reduce((max, course) => {
    const { percent } = getCourseProgress(course, state.completedSegmentIds);
    return Math.max(max, percent);
  }, 0);

  const getBadgeProgress = (badgeId) => {
    if (badgeId === 'first-step') {
      const current = Math.min(totalCompleted, 1);
      return { percent: (current / 1) * 100, label: `${current} / 1 segment` };
    }
    if (badgeId === 'three-day-rhythm') {
      const current = Math.min(state.streakDays, 3);
      return { percent: (current / 3) * 100, label: `${current} / 3 days` };
    }
    if (badgeId === 'five-segment-focus') {
      const current = Math.min(totalCompleted, 5);
      return { percent: (current / 5) * 100, label: `${current} / 5 segments` };
    }
    return {
      percent: highestCoursePercent,
      label: `${highestCoursePercent}% best course`
    };
  };

  const completedCourses = COURSES.filter((course) => {
    const { completedCount, totalCount } = getCourseProgress(
      course,
      state.completedSegmentIds
    );
    return totalCount > 0 && completedCount === totalCount;
  });

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <section className="student-stats-grid" aria-label="Learning summary">
          <div className="student-stat-box">
            <span className="student-stat-box__label">Current Streak</span>
            <span className="student-stat-box__value">
              {state.streakDays} {state.streakDays === 1 ? 'day' : 'days'}
            </span>
            <span className="student-stat-box__hint">
              {state.streakDays === 0 ? 'Start a lesson to begin' : 'Steady daily momentum'}
            </span>
          </div>

          <div className="student-stat-box">
            <span className="student-stat-box__label">Effort Points</span>
            <span className="student-stat-box__value">{state.effortPoints}</span>
            <span className="student-stat-box__hint">+10 points per completed segment</span>
          </div>

          <div className="student-stat-box">
            <span className="student-stat-box__label">Segments Completed</span>
            <span className="student-stat-box__value">
              {totalCompleted} of {totalSegments}
            </span>
            <span className="student-stat-box__hint">Across all enrolled courses</span>
          </div>

          <div className="student-stat-box">
            <span className="student-stat-box__label">Badges Unlocked</span>
            <span className="student-stat-box__value">
              {unlockedCount} of {badges.length}
            </span>
            <span className="student-stat-box__hint">Earned at your own pace</span>
          </div>
        </section>

        <section className="student-section" aria-labelledby="weekly-rhythm-heading">
          <h2 id="weekly-rhythm-heading" className="student-h2">
            This Week
          </h2>
          <div className="student-week-grid">
            {WEEK_DAYS.map((day, idx) => {
              const active = Boolean(state.weeklyActivity?.[idx]);
              return (
                <div
                  key={day}
                  className={`student-day-tile ${active ? 'student-day-tile--active' : ''}`}
                >
                  <span className="student-day-tile__name">{day}</span>
                  <span className="student-day-tile__mark" aria-hidden="true">
                    {active ? '✓' : '·'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="student-section" aria-labelledby="badges-heading">
          <div className="student-section__header">
            <h2 id="badges-heading" className="student-h2">
              Milestones &amp; Badges
            </h2>
            <span className="student-step-counter">
              {unlockedCount} of {badges.length} earned
            </span>
          </div>

          <div className="student-trophy-grid">
            {badges.map((badge) => {
              const progress = getBadgeProgress(badge.id);

              return (
                <article
                  key={badge.id}
                  className={`student-trophy-card ${
                    badge.unlocked ? 'student-trophy-card--unlocked' : ''
                  }`}
                >
                  <div className="student-trophy-card__seal-wrap">
                    <div className="student-trophy-card__seal">
                      <BadgeIcon id={badge.id} />
                    </div>
                    {badge.unlocked && (
                      <span className="student-trophy-card__check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </div>

                  <h3 className="student-trophy-card__title">{badge.title}</h3>
                  <p className="student-trophy-card__desc">{badge.description}</p>

                  <div className="student-trophy-card__footer">
                    {badge.unlocked ? (
                      <span className="student-trophy-card__earned-pill">Unlocked</span>
                    ) : (
                      <div className="student-trophy-card__progress">
                        <div className="student-trophy-card__bar">
                          <div
                            className="student-trophy-card__bar-fill"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <span className="student-trophy-card__progress-text">
                          {progress.label}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="student-section" aria-labelledby="course-completion-heading">
          <h2 id="course-completion-heading" className="student-h2">
            Course Completion
          </h2>

          {completedCourses.length === 0 ? (
            <p className="student-subtitle">No courses completed yet.</p>
          ) : (
            <div className="student-course-list">
              {completedCourses.map((course) => {
                const { completedCount, totalCount } = getCourseProgress(
                  course,
                  state.completedSegmentIds
                );

                return (
                  <div key={course.id} className="student-progress-course-row">
                    <div>
                      <div className="student-course-row-card__title">{course.title}</div>
                      <div className="student-course-row-card__count">
                        {completedCount} of {totalCount} complete (100%)
                      </div>
                    </div>

                    <button
                      type="button"
                      className="student-ghost-btn student-ghost-btn--sm"
                      onClick={() => navigate(`/courses/${course.id}`)}
                    >
                      Review ▸
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}