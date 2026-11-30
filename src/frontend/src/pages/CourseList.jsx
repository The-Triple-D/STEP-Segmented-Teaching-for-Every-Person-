import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COURSES, getCourseProgress, getStudentState } from '../context/studentStore';

export default function CourseList() {
  const navigate = useNavigate();
  const [state] = useState(() => getStudentState());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filteredCourses = COURSES.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(query.toLowerCase()) ||
      course.instructor.toLowerCase().includes(query.toLowerCase());
    if (!matchesSearch) return false;

    const { completedCount, totalCount } = getCourseProgress(course, state.completedSegmentIds);
    if (filter === 'COMPLETED') return completedCount === totalCount;
    if (filter === 'IN_PROGRESS') return completedCount < totalCount;
    return true;
  });

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-filter-bar">
          <label htmlFor="course-search" className="student-sr-only">
            Search courses
          </label>
          <input
            id="course-search"
            type="search"
            className="student-search-input"
            placeholder="Search by course or instructor..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="student-format-chips" role="group" aria-label="Filter courses">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'IN_PROGRESS', label: 'In progress' },
              { id: 'COMPLETED', label: 'Completed' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`student-chip-btn ${
                  filter === item.id ? 'student-chip-btn--active' : ''
                }`}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="student-empty-box">
            No matching courses found — try clearing your search filter.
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