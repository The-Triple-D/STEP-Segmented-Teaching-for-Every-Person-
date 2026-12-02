import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { useAuth } from './context/useAuth.js'
import LandingPage from './pages/LandingPage.jsx'
import Home from './pages/Home.jsx'
import CourseList from './pages/CourseList.jsx'
import CourseModules from './pages/CourseModules.jsx'
import LessonList from './pages/LessonList.jsx'
import LessonPage from './pages/LessonPage.jsx'
import SegmentView from './pages/SegmentView.jsx'
import CheckIn from './pages/CheckIn.jsx'
import Progress from './pages/Progress.jsx'
import Settings from './pages/Settings.jsx'
import Register from './pages/Register.jsx'
import Login from './pages/Login.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import EditAccount from './pages/EditAccount.jsx'
import NotFound from './pages/NotFound.jsx'
import InstructorDashboard from './pages/InstructorDashboard.jsx'
import InstructorCourseModules from './pages/InstructorCourseModules.jsx'
import InstructorUpload from './pages/InstructorUpload.jsx'
import InstructorModuleEditor from './pages/InstructorModuleEditor.jsx'
import InstructorDropOff from './pages/InstructorDropOff.jsx'

function RoleDashboard() {
  const { user } = useAuth()
  if (user?.isInstructor || user?.role?.toUpperCase() === 'INSTRUCTOR') {
    return <InstructorDashboard />
  }
  return <Home />
}

function InstructorOnlyRoute({ children }) {
  const { user } = useAuth() || {}
  const isInstructor =
    Boolean(user?.isInstructor) ||
    String(user?.role || '').toLowerCase() === 'instructor'

  if (!isInstructor) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<Layout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<RoleDashboard />} />
          <Route path="/courses" element={<CourseList />} />
          <Route path="/courses/:courseId" element={<CourseModules />} />
          <Route path="/courses/:courseId/modules/:moduleId" element={<LessonList />} />
          <Route path="/courses/:courseId/lessons/:moduleId" element={<LessonList />} />
          <Route path="/lessons/:segmentId" element={<LessonPage />} />
          <Route path="/segments/:id" element={<SegmentView />} />
          <Route path="/checkin/:id" element={<CheckIn />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/account" element={<EditAccount />} />

          {/* Instructor Routes (Guarded by PR #32 InstructorOnlyRoute) */}
          <Route
            path="/instructor/dashboard"
            element={
              <InstructorOnlyRoute>
                <InstructorDashboard />
              </InstructorOnlyRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId"
            element={
              <InstructorOnlyRoute>
                <InstructorCourseModules />
              </InstructorOnlyRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId/upload"
            element={
              <InstructorOnlyRoute>
                <InstructorUpload />
              </InstructorOnlyRoute>
            }
          />
          <Route
            path="/instructor/courses/:courseId/modules/:moduleId/edit"
            element={
              <InstructorOnlyRoute>
                <InstructorModuleEditor />
              </InstructorOnlyRoute>
            }
          />
          <Route
            path="/instructor/analytics"
            element={
              <InstructorOnlyRoute>
                <InstructorDropOff />
              </InstructorOnlyRoute>
            }
          />
          <Route
            path="/instructor/analytics/:courseId"
            element={
              <InstructorOnlyRoute>
                <InstructorDropOff />
              </InstructorOnlyRoute>
            }
          />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}