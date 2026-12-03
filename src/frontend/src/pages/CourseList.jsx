import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  getActiveCourses,
  getCourseProgress,
  getStudentState,
  syncCoursesFromBackend,
  syncProgressFromBackend,
} from '../context/studentStore';

export default function CourseList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());

  const query = searchParams.get('search') ?? '';
  const filter = searchParams.get('status') ?? 'ALL';

  useEffect(() => {
    const controller = new AbortController();

    syncCoursesFromBackend(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setCourses(loaded);
      })
      .catch((err) => {
        void err;
      });

    if (user?.id && user?.isStudent) {
      syncProgressFromBackend(user.id, controller.signal)
        .then(({ state: nextState }) => {
          if (!controller.signal.aborted) setState(nextState);
        })
        .catch((err) => {
          void err;
        });
    }

    return () => controller.abort();
  }, [user?.id, user?.isStudent]);

  function updateSearchParam(key, value, defaultValue) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!value || value === defaultValue) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
        return next;
      },
      { replace: true }
    );
  }

  const filteredCourses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesSearch =
        !normalizedQuery ||
        course.title.toLowerCase().includes(normalizedQuery) ||
        (course.instructor || '').toLowerCase().includes(normalizedQuery);
      if (!matchesSearch) return false;

      const { completedCount, totalCount } = getCourseProgress(
        course,
        state.completedSegmentIds
      );
      if (filter === 'COMPLETED') return totalCount > 0 && completedCount === totalCount;
      if (filter === 'IN_PROGRESS') return totalCount === 0 || completedCount < totalCount;
      return true;
    });
  }, [courses, query, filter, state.completedSegmentIds]);

  const hasActiveFilters = Boolean(query.trim()) || filter !== 'ALL';

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1 1 280px' }}>
            <label htmlFor="course-search" className="student-sr-only">
              Search courses
            </label>
            <input
              id="course-search"
              type="search"
              className="student-search-input"
              style={{ width: '100%', maxWidth: '275px' }}
              placeholder="Search by course or instructor..."
              value={query}
              onChange={(e) => updateSearchParam('search', e.target.value, '')}
            />
            {hasActiveFilters && (
              <button
                type="button"
                className="student-ghost-btn student-ghost-btn--sm"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="student-format-chips" role="group" aria-label="Filter courses">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'IN_PROGRESS', label: 'In progress' },
              { id: 'COMPLETED', label: 'Completed' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`student-chip-btn ${
                  filter === item.id ? 'student-chip-btn--active' : ''
                }`}
                aria-pressed={filter === item.id}
                onClick={() => updateSearchParam('status', item.id, 'ALL')}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="student-empty-box">
            No matching courses found.
          </div>
        ) : (
          <div className="student-course-list">
            {filteredCourses.map((course) => {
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
                      {completedCount} of {totalCount} complete ({percent}%)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}