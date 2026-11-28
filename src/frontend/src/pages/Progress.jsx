import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { loadProgressDashboard } from '../context/progressApi.js'
import './Progress.css'

function getPercentage(course) {
  if (course.totalSegments === 0) {
    return 0
  }

  if (course.completedSegments === course.totalSegments) {
    return 100
  }

  return Math.min(
    99,
    Math.round(
      (course.completedSegments / course.totalSegments) * 100
    )
  )
}

function getCourseStatus(course) {
  if (
    course.totalSegments > 0 &&
    course.completedSegments === course.totalSegments
  ) {
    return 'Completed'
  }

  if (course.completedSegments > 0) {
    return 'In progress'
  }

  return 'Not started'
}

function StudentProgressDashboard({ userId, dashboardUser }) {
  const [result, setResult] = useState({
    status: 'loading',
    data: null,
  })

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await loadProgressDashboard(
          userId,
          controller.signal
        )

        if (controller.signal.aborted) return

        setResult({
          status: 'success',
          data,
        })
      } catch {
        if (controller.signal.aborted) return

        setResult({
          status: 'error',
          data: null,
        })
      }
    }

    load()

    return () => controller.abort()
  }, [userId, attempt])

  function retry() {
    setResult({
      status: 'loading',
      data: null,
    })

    setAttempt((value) => value + 1)
  }

  const courses = result.data?.courses ?? []
  const streak = result.data?.streak

  const coursesStarted = courses.filter(
    (course) => course.completedSegments > 0
  ).length

  const coursesCompleted = courses.filter(
    (course) =>
      course.totalSegments > 0 &&
      course.completedSegments === course.totalSegments
  ).length

  const segmentsCompleted = courses.reduce(
    (total, course) => total + course.completedSegments,
    0
  )

  return (
    <section className="progress-shell" aria-labelledby="progress-title">
      <div className="progress-heading">
        <h1 id="progress-title">My Progress</h1>

        {dashboardUser && (
          <p className="progress-welcome">
            Welcome back, {dashboardUser.firstName}!
          </p>
        )}

        <p>
          Every small step is progress.
          Learn at your own pace.
        </p>
      </div>

      {result.status === 'loading' && (
        <div className="progress-message">
          <p role="status">Loading your progress...</p>
        </div>
      )}

      {result.status === 'error' && (
        <div className="progress-message">
          <p role="alert">
            Unable to load your progress.
            Please check your connection and try again.
          </p>

          <button
            type="button"
            className="progress-browse-link"
            onClick={retry}
          >
            Try again
          </button>
        </div>
      )}

      {result.status === 'success' && (
        <>
          <section
            className="progress-section"
            aria-labelledby="progress-overview-title"
          >
            <h2 id="progress-overview-title">Progress overview</h2>

            <dl className="progress-overview">
              <div className="progress-stat">
                <dt>Courses started</dt>
                <dd>{coursesStarted}</dd>
              </div>

              <div className="progress-stat">
                <dt>Courses completed</dt>
                <dd>{coursesCompleted}</dd>
              </div>

              <div className="progress-stat">
                <dt>Segments completed</dt>
                <dd>{segmentsCompleted}</dd>
              </div>

              <div className="progress-stat">
                <dt>Study streak</dt>
                <dd>
                  {streak.currentStreak}{' '}
                  {streak.currentStreak === 1 ? 'day' : 'days'}
                </dd>
              </div>
            </dl>
          </section>

          <section
            className="progress-section"
            aria-labelledby="course-progress-title"
          >
            <h2 id="course-progress-title">Course progress</h2>

            <div className="progress-courses">
              {courses.length === 0 && (
                <div className="progress-message">
                  <p>No courses are available yet.</p>
                </div>
              )}

              {courses.map((course) => {
                const percentage = getPercentage(course)

                return (
                  <article className="progress-course-card" key={course.id}>
                    <div className="progress-course-heading">
                      <h3>{course.title}</h3>

                      <span className="progress-percentage">
                        {percentage}%
                      </span>
                    </div>

                    <progress
                      className="progress-bar"
                      value={percentage}
                      max={100}
                      aria-label={`${course.title} progress`}
                    >
                      {percentage}%
                    </progress>

                    <div className="progress-course-details">
                      <span>
                        {course.completedSegments} of{' '}
                        {course.totalSegments} segments completed
                      </span>

                      <span className="progress-course-status">
                        {getCourseStatus(course)}
                      </span>
                    </div>

                    {course.totalSegments === 0 && (
                      <p className="progress-muted">
                        No learning segments are available yet.
                      </p>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          <section
            className="progress-section progress-streak-card"
            aria-labelledby="progress-streak-title"
          >
            <h2 id="progress-streak-title">Your learning streak</h2>

            <p className="progress-streak-count">
              {streak.currentStreak}{' '}
              {streak.currentStreak === 1
                ? 'consecutive day'
                : 'consecutive days'}
            </p>

            <p className="progress-muted">This week's study activity</p>

            <ul className="progress-week">
              {streak.week.map((item) => (
                <li
                  key={item.day}
                  className={`progress-day${item.studied ? ' progress-day-studied' : ''}`}
                >
                  <span>{item.day.slice(0, 3)}</span>

                  <span className="progress-day-symbol" aria-hidden="true">
                    {item.studied ? '✓' : '—'}
                  </span>

                  <span className="progress-day-status">
                    {item.studied
                      ? 'Studied'
                      : item.upcoming
                        ? 'Upcoming'
                        : 'No completion'}
                  </span>
                </li>
              ))}
            </ul>

            <p className="progress-muted">
              Streaks count days with new segment completions.
              Taking breaks is okay too.
            </p>
          </section>
        </>
      )}

      <div className="progress-actions">
        <Link to="/courses" className="progress-browse-link">
          Browse courses
        </Link>

        {dashboardUser && (
          <Link
            to="/account"
            className="progress-browse-link progress-account-link"
          >
            Edit account
          </Link>
        )}
      </div>
    </section>
  )
}

export default function Progress({ dashboardUser }) {
  const { user } = useAuth()

  if (!user || String(user.role).toLowerCase() !== 'student') {
    return (
      <section className="progress-shell" aria-labelledby="progress-title">
        <div className="progress-heading">
          <h1 id="progress-title">Student Progress</h1>

          <p>
            The personal learning progress dashboard is only
            available to student accounts.
          </p>
        </div>

        <div className="progress-actions">
          <Link to="/dashboard" className="progress-browse-link">
            Back to Home
          </Link>
        </div>
      </section>
    )
  }

  return (
    <StudentProgressDashboard
      key={user.id}
      userId={user.id}
      dashboardUser={dashboardUser}
    />
  )
}
