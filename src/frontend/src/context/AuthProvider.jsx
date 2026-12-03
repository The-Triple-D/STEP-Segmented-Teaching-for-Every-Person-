import { useState } from 'react'
import { AuthContext } from './authContext.js'

const SESSION_KEY = 'step_session'
const API_BASE = 'http://localhost:8080/user/api'

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeSession(userObj, remember) {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  const store = remember ? localStorage : sessionStorage
  store.setItem(SESSION_KEY, JSON.stringify(userObj))
}

function publicUser(u, password = '') {
  if (!u) return null
  const isStudent = Boolean(u.isStudent)
  const isInstructor = Boolean(u.isInstructor)
  const isAdmin = Boolean(u.isAdmin)
  const role = u.role || (isInstructor ? 'instructor' : isStudent ? 'student' : 'user')
  return {
    id: u.id,
    schoolId: u.schoolId || '',
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    password: password || u.password || '',
    isStudent,
    isInstructor,
    isAdmin,
    role,
  }
}

async function parseError(res, fallbackMessage) {
  try {
    const data = await res.json()
    if (data.message && data.message !== 'No message available') {
      return data.message
    }
  } catch (err) { void err; }
  if (res.status === 409) return 'An account with this email or school ID is already registered.'
  if (res.status === 401) return 'Invalid email/ID or password.'
  return fallbackMessage
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => publicUser(readStoredUser()))

  async function register({ firstName, lastName, email, password, role }) {
    const cleanEmail = email.trim().toLowerCase()
    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: cleanEmail,
      passwordHash: password,
      isStudent: role === 'student',
      isInstructor: role === 'instructor',
      isAdmin: false,
    }

    try {
      const res = await fetch(`${API_BASE}/createUser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Could not create account.')
        return { ok: false, error: message }
      }
      const created = publicUser(await res.json(), password)
      return { ok: true, user: created }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  async function login(identifier, password, role, remember = false) {
    const cleanIdentifier = identifier.trim()

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanIdentifier, passwordHash: password }),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Invalid email/ID or password.')
        return { ok: false, error: message }
      }
      const found = publicUser(await res.json(), password)
      if (role === 'student' && !found.isStudent) {
        return { ok: false, error: 'This account is not registered as a student.' }
      }
      if (role === 'instructor' && !found.isInstructor) {
        return { ok: false, error: 'This account is not registered as an instructor.' }
      }
      writeSession(found, remember)
      setUser(found)
      return { ok: true, user: found }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(SESSION_KEY)
    setUser(null)
  }

  async function requestReset(email) {
    try {
      const res = await fetch(`${API_BASE}/forgotPassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Could not send verification code.')
        return { ok: false, error: message }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  async function verifyOtp(email, otp) {
    try {
      const res = await fetch(`${API_BASE}/verifyOtp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Invalid or expired verification code.')
        return { ok: false, error: message }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  async function resetPassword(email, otp, newPassword) {
    try {
      const res = await fetch(`${API_BASE}/resetPassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword,
        }),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Invalid or expired verification code.')
        return { ok: false, error: message }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  async function updateAccount({ firstName, lastName, email, schoolId, currentPassword, newPassword }) {
    if (!user) return { ok: false, error: 'Account not found.' }
    const cleanEmail = email.trim().toLowerCase()
    const cleanSchoolId = schoolId ? schoolId.trim() : null

    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: cleanEmail,
      schoolId: cleanSchoolId || null,
      isStudent: Boolean(user.isStudent),
      isInstructor: Boolean(user.isInstructor),
      isAdmin: Boolean(user.isAdmin),
      ...(currentPassword ? { currentPassword } : {}),
      ...(newPassword ? { passwordHash: newPassword } : {}),
    }

    try {
      const res = await fetch(`${API_BASE}/putUser?id=${encodeURIComponent(user.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const message = await parseError(res, 'Could not update account.')
        return { ok: false, error: message }
      }
      const updatedFromServer = await res.json()
      const nextPassword = newPassword || user.password || ''
      const updated = {
        ...publicUser(updatedFromServer, nextPassword),
        profileId: user.profileId ?? null,
      }
      const remember = Boolean(localStorage.getItem(SESSION_KEY))
      writeSession(updated, remember)
      setUser(updated)
      return { ok: true, user: updated }
    } catch {
      return { ok: false, error: 'Unable to reach the server. Check if the backend is running.' }
    }
  }

  const value = { user, register, login, logout, requestReset, verifyOtp, resetPassword, updateAccount }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}