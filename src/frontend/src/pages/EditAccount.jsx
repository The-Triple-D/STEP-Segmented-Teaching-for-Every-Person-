import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const ID_REGEX = /^\d{2}-\d{4}-\d{3}$/

export default function EditAccount() {
  const { user, updateAccount } = useAuth()
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    schoolId: user?.schoolId || '',
    currentPassword: user?.password || '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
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

  const isInstructor =
    Boolean(user.isInstructor) ||
    String(user.role || '').toLowerCase() === 'instructor'
  const idLabel = isInstructor ? 'Instructor ID' : 'Student ID'

  function update(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (!value) {
      if (name === 'currentPassword') setShowCurrentPassword(false)
      if (name === 'newPassword') setShowNewPassword(false)
      if (name === 'confirmPassword') setShowConfirmPassword(false)
    }
    setError('')
    setMessage('')
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    const firstName = form.firstName.trim()
    const lastName = form.lastName.trim()
    const email = form.email.trim()
    const schoolId = form.schoolId.trim()

    if (!firstName || !lastName) {
      return setError('First name and last name are required.')
    }
    if (!email) {
      return setError('University email is required.')
    }
    if (schoolId && !ID_REGEX.test(schoolId)) {
      return setError(`${idLabel} must follow the format 24-1234-567.`)
    }

    const wantsPasswordChange =
      Boolean(form.newPassword) || Boolean(form.confirmPassword)

    if (wantsPasswordChange) {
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
      firstName,
      lastName,
      email,
      schoolId,
      ...(wantsPasswordChange
        ? {
            currentPassword: form.currentPassword,
            newPassword: form.newPassword,
          }
        : {}),
    })
    setSubmitting(false)

    if (!result.ok) {
      return setError(result.error)
    }

    setMessage('Account updated successfully.')
    setForm((prev) => ({
      ...prev,
      firstName,
      lastName,
      email,
      schoolId,
      currentPassword: wantsPasswordChange ? prev.newPassword : prev.currentPassword,
      newPassword: '',
      confirmPassword: '',
    }))
  }

  return (
    <main id="main-content" className="student-container" tabIndex={-1}>
      <div className="student-breadcrumb-bar">
        <Link to="/dashboard" className="student-back-link">
          ◂ Back to Dashboard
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

        <form onSubmit={submit} className="student-account-form" noValidate>
          <div className="step-field-row">
            <label className="step-field">
              <span>First name *</span>
              <input
                name="firstName"
                value={form.firstName}
                onChange={update}
                required
              />
            </label>

            <label className="step-field">
              <span>Last name *</span>
              <input
                name="lastName"
                value={form.lastName}
                onChange={update}
                required
              />
            </label>
          </div>

          <label className="step-field">
            <span>University email *</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              required
            />
          </label>

          <label className="step-field">
            <span>{idLabel}</span>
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
            <div className="step-password-wrap">
              <input
                name="currentPassword"
                type={showCurrentPassword ? 'text' : 'password'}
                value={form.currentPassword}
                onChange={update}
                placeholder="••••••••"
                autoComplete="off"
              />
              {form.currentPassword.length > 0 && (
              <button
                type="button"
                className="step-password-toggle"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                aria-pressed={showCurrentPassword}
                aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
              >
                {showCurrentPassword ? 'Hide' : 'Show'}
              </button>
            )}
            </div>
          </label>

          <div className="step-field-row">
            <label className="step-field">
              <span>New password (8+ chars)</span>
              <div className="step-password-wrap">
                <input
                  name="newPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={update}
                  autoComplete="new-password"
                />
                {form.newPassword.length > 0 && (
                <button
                  type="button"
                  className="step-password-toggle"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-pressed={showNewPassword}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              )}
              </div>
            </label>

            <label className="step-field">
              <span>Confirm new password</span>
              <div className="step-password-wrap">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={update}
                  autoComplete="new-password"
                />
                {form.confirmPassword.length > 0 && (
                <button
                  type="button"
                  className="step-password-toggle"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-pressed={showConfirmPassword}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              )}
              </div>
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