import { useState } from 'react'
import { usePreferences } from '../context/usePreferences.js'
import './Settings.css'

export default function Settings() {
  const {
    preferences,
    studentId,
    loading,
    saving,
    error,
    canEdit,
    updatePreferences,
  } = usePreferences()

  const [changes, setChanges] = useState({})
  const [message, setMessage] = useState('')
  const [validationError, setValidationError] = useState('')

  const savedLineSpacing = Number(preferences.lineSpacing)

  const safeLineSpacing =
    Number.isFinite(savedLineSpacing) &&
    savedLineSpacing >= 1.0 &&
    savedLineSpacing <= 3.0
      ? Math.round(savedLineSpacing * 10) / 10
      : 1.5

  const draft = {
    ...preferences,
    lineSpacing: safeLineSpacing,
    ...changes,
  }

  function handleChange(field, value) {
    setChanges((previous) => ({
      ...previous,
      [field]: value,
    }))

    setMessage('')
    setValidationError('')
  }

  async function handleSave(e) {
    e.preventDefault()

    const fontSize = Number(draft.fontSize)
    const lineSpacing = Number(draft.lineSpacing)

    if (!Number.isFinite(fontSize) || fontSize < 0.85 || fontSize > 1.6) {
      setValidationError('Font size must be between 85% and 160%.')
      return
    }

    if (!Number.isFinite(lineSpacing) || lineSpacing < 1.0 || lineSpacing > 3.0) {
      setValidationError('Line spacing must be between 1.0 and 3.0.')
      return
    }

    if (!['TEXT', 'AUDIO', 'TRANSCRIPT', 'VISUAL_SUMMARY'].includes(draft.preferredFormat)) {
      setValidationError('Please select a valid learning format.')
      return
    }

    setValidationError('')
    setMessage('')

    const payload = { ...changes }

    if ('fontSize' in payload) {
      payload.fontSize = fontSize
    }

    if ('lineSpacing' in payload || savedLineSpacing !== safeLineSpacing) {
      payload.lineSpacing = lineSpacing
    }

    const success = await updatePreferences(payload)

    if (success) {
      setChanges({})
      setMessage(
        studentId
          ? 'Preferences saved successfully.'
          : 'Temporary preferences applied successfully.'
      )
    }
  }

  return (
    <section className="settings-shell" aria-labelledby="settings-title">
      <div className="settings-card">
        <h1 id="settings-title">Accessibility settings</h1>
        <p>Personalize your learning experience.</p>

        {loading && (
          <p role="status">Loading your preferences...</p>
        )}

        {!loading && !studentId && canEdit && (
          <p>These settings are temporary for non-student accounts.</p>
        )}

        <form onSubmit={handleSave}>
          <fieldset disabled={!canEdit} className="settings-fields">
            <legend>Display preferences</legend>

            <div className="settings-field">
              <label htmlFor="font-size">
                Font size: {Math.round(draft.fontSize * 100)}%
              </label>

              <input
                id="font-size"
                type="range"
                min="0.85"
                max="1.6"
                step="0.01"
                value={draft.fontSize}
                aria-valuetext={`${Math.round(draft.fontSize * 100)}%`}
                onChange={(e) => handleChange('fontSize', Number(e.target.value))}
              />

              <div className="settings-range-labels">
                <span>85%</span>
                <span>160%</span>
              </div>
            </div>

            <div className="settings-field">
              <label htmlFor="line-spacing">
                Line spacing: {Number(draft.lineSpacing).toFixed(1)}
              </label>

              <input
                id="line-spacing"
                type="range"
                min="1.0"
                max="3.0"
                step="0.1"
                value={draft.lineSpacing}
                aria-valuetext={`${Number(draft.lineSpacing).toFixed(1)} times the font size`}
                aria-describedby="line-spacing-help"
                onChange={(e) => handleChange('lineSpacing', Number(e.target.value))}
              />

              <div className="settings-range-labels">
                <span>1.0</span>
                <span>3.0</span>
              </div>

              <small id="line-spacing-help">
                Recommended line spacing: 1.5.
              </small>
            </div>

            <div className="settings-preview">
              <h2>Reading preview</h2>

              <p
                style={{
                  fontSize: `${draft.fontSize / preferences.fontSize}rem`,
                  lineHeight:
                    Number.isFinite(Number(draft.lineSpacing)) &&
                    Number(draft.lineSpacing) >= 1.0 &&
                    Number(draft.lineSpacing) <= 3.0
                      ? Number(draft.lineSpacing)
                      : safeLineSpacing,
                }}
              >
                Learn at your own pace. Make learning comfortable
                and accessible for you.
              </p>
            </div>

            <div className="settings-field">
              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={draft.highContrast}
                  onChange={(e) => handleChange('highContrast', e.target.checked)}
                />
                High contrast
              </label>

              <small>Increase contrast for better readability.</small>
            </div>

            <div className="settings-field">
              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={draft.lowStimulation}
                  onChange={(e) => handleChange('lowStimulation', e.target.checked)}
                />
                Low stimulation
              </label>

              <small>Reduce distracting animations and transitions.</small>
            </div>

            <div className="settings-field">
              <label htmlFor="preferred-format">
                Preferred learning format
              </label>

              <select
                id="preferred-format"
                value={draft.preferredFormat}
                onChange={(e) => handleChange('preferredFormat', e.target.value)}
              >
                <option value="TEXT">Text</option>
                <option value="AUDIO">Audio</option>
                <option value="TRANSCRIPT">Transcript</option>
                <option value="VISUAL_SUMMARY">Visual Summary</option>
              </select>
            </div>

            <button
              type="submit"
              className="step-btn-primary"
              disabled={!canEdit}
            >
              {saving ? 'SAVING...' : 'SAVE PREFERENCES'}
            </button>
          </fieldset>

          {(validationError || error) && (
            <p role="alert" className="step-auth-alert">
              {validationError || error}
            </p>
          )}

          {message && (
            <p role="status" className="step-auth-status">
              {message}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}
