import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function EditAccount() {
  const { user, updateAccount } = useAuth()
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    schoolId: user?.schoolId || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  if (!user) {
    return (
      <main id="main-content" className="student-container" tabIndex={-1}>
        <section className="student-account-card">
          <h1 className="student-h1">Edit account</h1>
          <p role="alert" className="step-auth-alert">
            You must be signed in to edit your account.
          </p>
          <Link to="/" className="student-text-link">
            Go to login
          </Link>
        </section>
      </main>
    )
  }

  function update(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (form.newPassword) {
      if (!form.currentPassword) {
        return setError('Current password is required to change your password.')
      }
      if (form.newPassword.length < 8) {
        return setError('New password must be at least 8 characters.')
      }
      if (form.newPassword !== form.confirmPassword) {
        return setError('New password and confirmation do not match.')
      }
    }

    setSubmitting(true)
    const result = await updateAccount({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      schoolId: form.schoolId,
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    })
    setSubmitting(false)

    if (!result.ok) {
      return setError(result.error)
    }

    setMessage('Account updated successfully.')
    setForm((prev) => ({
      ...prev,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }))
  }

  return (
    <main id="main-content" className="student-container" tabIndex={-1}>
      <div className="student-breadcrumb-bar">
        <Link to="/dashboard" className="student-back-link">
          ◀ Back to Home
        </Link>
      </div>

      <section className="student-account-card">
        {error && (
          <p role="alert" className="step-auth-alert">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="step-auth-status">
            {message}
          </p>
        )}

        <form onSubmit={submit} className="student-account-form">
          <div className="step-field-row">
            <label className="step-field">
              <span>First name</span>
              <input
                name="firstName"
                value={form.firstName}
                onChange={update}
                required
              />
            </label>

            <label className="step-field">
              <span>Last name</span>
              <input
                name="lastName"
                value={form.lastName}
                onChange={update}
                required
              />
            </label>
          </div>

          <label className="step-field">
            <span>University email</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              required
            />
          </label>

          <label className="step-field">
            <span>School / Employee ID</span>
            <input
              name="schoolId"
              type="text"
              value={form.schoolId}
              onChange={update}
              placeholder="e.g. 24-1234-567"
            />
          </label>

          <hr className="student-account-divider" />
          <h2 className="student-h2">Change password (optional)</h2>

          <label className="step-field">
            <span>Current password</span>
            <input
              name="currentPassword"
              type="password"
              value={form.currentPassword}
              onChange={update}
              autoComplete="current-password"
            />
          </label>

          <div className="step-field-row">
            <label className="step-field">
              <span>New password</span>
              <input
                name="newPassword"
                type="password"
                value={form.newPassword}
                onChange={update}
                autoComplete="new-password"
              />
            </label>

            <label className="step-field">
              <span>Confirm new password</span>
              <input
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={update}
                autoComplete="new-password"
              />
            </label>
          </div>

          <div className="student-account-actions">
            <button type="submit" className="student-primary-btn" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}