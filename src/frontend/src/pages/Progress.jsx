import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  computeBadges,
  getStudentState,
  syncProgressFromBackend,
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
  const { user } = useAuth();
  const isStudent =
    Boolean(user?.isStudent) ||
    String(user?.role || '').toLowerCase() === 'student';

  const [state, setState] = useState(() => getStudentState());
  const [backendCourses, setBackendCourses] = useState([]);
  const [loading, setLoading] = useState(isStudent);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user?.id || !isStudent) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    syncProgressFromBackend(user.id, controller.signal)
      .then(({ dashboard, state: nextState }) => {
        if (controller.signal.aborted) return;
        setState(nextState);
        setBackendCourses(dashboard.courses || []);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoadError(err.message || 'Unable to load progress from server.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user?.id, isStudent, attempt]);

  if (!user || !isStudent) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box">
            <p>The personal learning progress dashboard is only available to student accounts.</p>
            <Link to="/dashboard" className="student-back-link">
              ◂ Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const courseSummaries = backendCourses.map((c) => {
    const percent =
      c.totalSegments > 0
        ? Math.round((c.completedSegments / c.totalSegments) * 100)
        : 0;
    const statusLabel =
      c.totalSegments > 0 && c.completedSegments === c.totalSegments
        ? 'Completed'
        : c.completedSegments > 0
        ? 'In progress'
        : 'Not started';

    return {
      id: c.id,
      title: c.title,
      completedCount: c.completedSegments,
      totalCount: c.totalSegments,
      percent,
      statusLabel,
    };
  });

  const coursesStarted = courseSummaries.filter((c) => c.completedCount > 0).length;
  const anyCourseComplete = courseSummaries.some(
    (c) => c.totalCount > 0 && c.completedCount === c.totalCount
  );

  const badges = computeBadges(state).map((badge) =>
    badge.id === 'course-finisher'
      ? { ...badge, unlocked: badge.unlocked || anyCourseComplete }
      : badge
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalCompleted = state.completedSegmentIds.length;
  const totalSegments = courseSummaries.reduce((sum, c) => sum + c.totalCount, 0);
  const highestCoursePercent = courseSummaries.reduce(
    (max, c) => Math.max(max, c.percent),
    0
  );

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
      label: `${highestCoursePercent}% best course`,
    };
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        {loading && (
          <div className="student-empty-box" role="status">
            Loading your progress...
          </div>
        )}

        {loadError && (
          <div className="student-empty-box" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="student-primary-btn student-primary-btn--sm"
              onClick={() => setAttempt((v) => v + 1)}
            >
              Try again
            </button>
          </div>
        )}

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
            <span className="student-stat-box__hint">
              Across {coursesStarted} {coursesStarted === 1 ? 'course' : 'courses'} started
            </span>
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
            Course Progress
          </h2>

          {courseSummaries.length === 0 ? (
            <p className="student-subtitle">
              Your course progress will appear here when you start learning.
            </p>
          ) : (
            <div className="student-course-list">
              {courseSummaries.map((course) => (
                <div key={course.id} className="student-progress-course-row">
                  <div style={{ flex: 1 }}>
                    <div className="student-course-row-card__title">{course.title}</div>
                    <div className="student-course-row-card__count">
                      {course.completedCount} of {course.totalCount} segments complete ({course.percent}%) · {course.statusLabel}
                    </div>
                    <div
                      className="student-linear-bar"
                      style={{ marginTop: '0.5rem' }}
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={course.totalCount}
                      aria-valuenow={course.completedCount}
                      aria-label={`${course.title} progress`}
                    >
                      <div
                        className="student-linear-bar__fill"
                        style={{ width: `${course.percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="student-ghost-btn student-ghost-btn--sm"
                    onClick={() => navigate(`/courses/${course.id}`)}
                  >
                    {course.percent === 100 ? 'Review ▸' : 'Open ▸'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}