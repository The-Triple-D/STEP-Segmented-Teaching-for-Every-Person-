import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/" replace state={{ from }} />
  }
  return <Outlet />
}