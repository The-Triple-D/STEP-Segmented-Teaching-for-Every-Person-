import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import StepLogo from './StepLogo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { useAuth } from '../context/useAuth.js'
import {
  findCourseAndSegment,
  getActiveCourses,
} from '../context/studentStore'
import {
  findCourseAndLesson,
  getInstructorCourses,
} from '../context/instructorStore'
import '../styles/student.css'

function getTopbarHeader(pathname, user) {
  const isInstructor =
    user?.isInstructor ||
    user?.role?.toUpperCase() === 'INSTRUCTOR' ||
    pathname.startsWith('/instructor')

  if (isInstructor) {
    if (pathname === '/dashboard' || pathname === '/instructor/dashboard') {
      return {
        title: 'Instructor Dashboard',
      }
    }

    const courses = getInstructorCourses()

    if (pathname.endsWith('/upload')) {
      return {
        title: 'Instructor Auto-Chunk',
      }
    }

    if (pathname.endsWith('/edit')) {
      const parts = pathname.split('/')
      const courseId = parts[3]
      const lessonId = parts[5]
      const { lesson } = findCourseAndLesson(courseId, lessonId)
      return {
        title: `Instructor Review & Edit: ${lesson?.title || 'Lesson'}`,
      }
    }

    if (pathname.startsWith('/instructor/courses/')) {
      const courseId = pathname.split('/')[3]
      const active = courses.find((c) => c.id === courseId) || courses[0]
      return {
        title: active?.title || 'Course Lessons',
      }
    }

    if (pathname.startsWith('/instructor/analytics')) {
      return {
        title: 'Instructor Drop-Off',
      }
    }
  }

  if (pathname === '/dashboard') {
    return {
      title: 'Student Dashboard',
    }
  }

  if (pathname === '/courses') {
    return {
      title: 'Student Courses',
    }
  }

  if (pathname.startsWith('/courses/')) {
    const parts = pathname.split('/').filter(Boolean)
    const courseId = parts[1]
    const lessonId = parts[3]
    const activeCourses = getActiveCourses()
    const course = activeCourses.find((c) => c.id === courseId) || activeCourses[0]

    if (lessonId && course) {
      const list = course.lessons || course.modules || []
      const mod = list.find((m) => m.id === lessonId) || list[0]
      return {
        title: mod?.title || course.title || 'Lesson',
      }
    }

    return {
      title: course?.title || 'Course Lessons',
    }
  }

  if (pathname.startsWith('/lessons/')) {
    const segmentId = pathname.replace('/lessons/', '').split('/')[0]
    const { course, lesson } = findCourseAndSegment(segmentId)
    return {
      title: lesson?.title || course?.title || 'Lesson',
    }
  }

  if (pathname === '/progress') {
    return {
      title: 'Student Progress',
    }
  }

  if (pathname === '/settings') {
    return {
      title: 'Accessibility Settings',
    }
  }

  if (pathname === '/account') {
    return {
      title: 'Edit Account',
    }
  }

  return null
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  const isInstructor =
    user?.isInstructor ||
    user?.role?.toUpperCase() === 'INSTRUCTOR' ||
    pathname.startsWith('/instructor')

  const instructorCourses = isInstructor ? getInstructorCourses() : []
  const defaultUploadCourseId = instructorCourses[0]?.id || 'default'

  const headerInfo = getTopbarHeader(pathname, user)

  useEffect(() => {
  const pageTitle = headerInfo?.title?.trim();
  document.title = pageTitle
    ? pageTitle.startsWith('STEP')
      ? pageTitle
      : `STEP ${pageTitle}`
    : 'STEP Segmented Teaching for Every Person';
}, [headerInfo?.title, pathname]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  function handleLogout() {
    setMenuOpen(false)
    logout()
    navigate('/')
  }

  const displayName = user
    ? user.lastName && user.firstName
      ? `${user.lastName}, ${user.firstName}`
      : user.firstName || user.email
    : 'Guest'

  const email = user?.email || ''

  return (
    <div className="app-shell">
      <a href="#main-content" className="student-skip-link">
        Skip to main content
      </a>

      <aside className="app-sidebar" aria-label={isInstructor ? 'Instructor sidebar' : 'Student sidebar'}>
        <div className="app-sidebar__top">
          <Link
            to={isInstructor ? '/instructor/dashboard' : '/dashboard'}
            className="app-sidebar__brand"
          >
            <StepLogo
              compact
              style={{ width: '190px', maxWidth: '100%', height: 'auto', display: 'block' }}
            />
            <span className="app-sidebar__tagline">Segmented Teaching for Every Person</span>
          </Link>

          {isInstructor ? (
            <nav className="app-sidebar__nav" aria-label="Instructor navigation">
              <NavLink
                to="/instructor/dashboard"
                className={({ isActive }) =>
                  `app-sidebar__link ${
                    isActive || pathname === '/dashboard' ? 'app-sidebar__link--active' : ''
                  }`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 10.5 12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 9.5V20h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to={`/instructor/courses/${defaultUploadCourseId}/upload`}
                className={({ isActive }) =>
                  `app-sidebar__link ${
                    isActive || pathname.endsWith('/upload') ? 'app-sidebar__link--active' : ''
                  }`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" strokeLinecap="round" />
                </svg>
                <span>Upload &amp; Chunk</span>
              </NavLink>

              <NavLink
                to="/instructor/analytics"
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 19h16" strokeLinecap="round" />
                  <path d="M7 15v-4M12 15V7M17 15v-6" strokeLinecap="round" />
                </svg>
                <span>Analytics</span>
              </NavLink>

              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Settings</span>
              </NavLink>
            </nav>
          ) : (
            <nav className="app-sidebar__nav" aria-label="Main navigation">
              <NavLink
                to="/dashboard"
                end
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 10.5 12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 9.5V20h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Home</span>
              </NavLink>

              <NavLink
                to="/courses"
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8 7h8M8 11h8" strokeLinecap="round" />
                </svg>
                <span>My Courses</span>
              </NavLink>

              <NavLink
                to="/progress"
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 19h16" strokeLinecap="round" />
                  <path d="M7 15v-4M12 15V7M17 15v-6" strokeLinecap="round" />
                </svg>
                <span>Progress</span>
              </NavLink>

              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `app-sidebar__link ${isActive ? 'app-sidebar__link--active' : ''}`
                }
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Settings</span>
              </NavLink>
            </nav>
          )}
        </div>

        <div className="app-sidebar__footer">
          <span className="app-sidebar__theme-label">Theme</span>
          <ThemeToggle inline />
        </div>
      </aside>

      <div className="app-main-col">
        <header className="app-topbar">
          {headerInfo ? (
            <div className="app-topbar__greeting">
              <h1 id="page-title" className="app-topbar__title">
                {headerInfo.title}
              </h1>
              {headerInfo.subtitle && (
                <p className="app-topbar__subtitle">{headerInfo.subtitle}</p>
              )}
            </div>
          ) : (
            <div className="app-topbar__spacer" />
          )}

          {user ? (
            <div className="student-profile-menu" ref={menuRef}>
              <button
                type="button"
                className="student-profile-trigger"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span className="student-profile-avatar" aria-hidden="true">
                  <svg viewBox="0 0 36 36" width="36" height="36">
                    <circle cx="18" cy="18" r="18" fill="rgba(74, 168, 166, 0.2)" />
                    <circle cx="18" cy="14" r="6" fill="var(--logo-step-3, #4aa8a6)" />
                    <path d="M8 31c1.8-6 6-9 10-9s8.2 3 10 9" fill="var(--logo-step-1, #163a5f)" />
                  </svg>
                </span>

                <span className="student-profile-info">
                  <span className="student-profile-name">{displayName}</span>
                  <span className="student-profile-email">{email}</span>
                </span>

                <span className="student-profile-caret" aria-hidden="true">
                  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                    {menuOpen ? (
                      <path d="M5 12.5L10 7.5L15 12.5" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </svg>
                </span>
              </button>

              {menuOpen && (
                <div className="student-profile-dropdown" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="student-profile-dropdown__item"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate('/account')
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                      <path d="M4 20c0-3.3 3.6-6 8-6 1.2 0 2.3.2 3.3.6" />
                      <path d="M17.5 15.5l2 2-4.5 4.5H13v-2l4.5-4.5Z" />
                    </svg>
                    <span>Edit Account</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="student-profile-dropdown__item"
                    onClick={handleLogout}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M16 17l5-5-5-5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/" className="student-ghost-btn student-ghost-btn--sm">
              Sign in
            </Link>
          )}
        </header>

        <div className="app-content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}