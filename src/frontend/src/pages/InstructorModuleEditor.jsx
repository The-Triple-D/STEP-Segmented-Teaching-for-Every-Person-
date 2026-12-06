import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  countWords,
  estimateMinutes,
  evaluateSegmentChecklist,
  findCourseAndLesson,
  updateLessonSegments,
} from '../context/instructorStore';
import '../styles/instructor.css';

function validateEditorSegments(segments) {
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!String(seg.title || '').trim()) {
      return `Segment ${i + 1}: Segment Title is required.`;
    }
    if (!String(seg.text || '').trim()) {
      return `Segment ${i + 1}: Lesson Transcript / Reading Text cannot be empty.`;
    }

    const ci = seg.checkin || {};
    const prompt = String(ci.prompt || '').trim();
    const nonEmptyOpts = (ci.options || []).map((o) => String(o || '').trim()).filter(Boolean);
    if (prompt || nonEmptyOpts.length > 0) {
      if (!prompt) {
        return `Segment ${i + 1}: Question Prompt is required when check-in options are provided.`;
      }
      if (nonEmptyOpts.length < 2) {
        return `Segment ${i + 1}: At least 2 non-empty answer options are required for a check-in question.`;
      }
    }
  }
  return '';
}

function normalizeEditableKeyPoints(rawKeyPoints) {
  if (!Array.isArray(rawKeyPoints)) return [];
  return rawKeyPoints.map((kp) =>
    typeof kp === 'string'
      ? { summary: kp, detail: '' }
      : { summary: kp?.summary || '', detail: kp?.detail || '' }
  );
}

function normalizeEditableFlashcards(rawFlashcards) {
  if (!Array.isArray(rawFlashcards)) return [];
  return rawFlashcards.map((card) => ({
    front: card?.front || '',
    back: card?.back || '',
  }));
}

function sanitizeSegmentsForSave(segments) {
  return segments.map((seg) => ({
    ...seg,
    keyPoints: normalizeEditableKeyPoints(seg.keyPoints)
      .map((kp) => ({
        summary: String(kp.summary || '').trim(),
        detail: String(kp.detail || '').trim(),
      }))
      .filter((kp) => kp.summary.length > 0 || kp.detail.length > 0)
      .map((kp) => ({
        summary: kp.summary,
        detail: kp.detail || null,
      })),
    flashcards: normalizeEditableFlashcards(seg.flashcards)
      .map((card) => ({
        front: String(card.front || '').trim(),
        back: String(card.back || '').trim(),
      }))
      .filter((card) => card.front.length > 0 && card.back.length > 0),
  }));
}

export default function InstructorModuleEditor() {
  const { courseId, moduleId } = useParams();

  const initial = useMemo(
    () => findCourseAndLesson(courseId, moduleId),
    [courseId, moduleId]
  );

  const [course] = useState(initial.course);
  const [lesson] = useState(initial.lesson);
  const [lessonStatus, setLessonStatus] = useState(initial.lesson?.status || 'draft');
  const [segments, setSegments] = useState(initial.lesson?.segments || []);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [activeIndex, setActiveIndex] = useState(() => {
    const segs = initial.lesson?.segments || [];
    const idx = segs.findIndex((s) => !evaluateSegmentChecklist(s).allPassed);
    return idx !== -1 ? idx : 0;
  });

  const [toastMessage, setToastMessage] = useState('');

  const readinessSummary = useMemo(() => {
    const evaluations = segments.map((s) => evaluateSegmentChecklist(s));
    return {
      altTextAll: evaluations.every((e) => e.altTextAdded),
      questionsAll: evaluations.every((e) => e.questionAdded),
      readyCount: evaluations.filter((e) => e.allPassed).length,
      allPassed: evaluations.every((e) => e.allPassed),
    };
  }, [segments]);

  if (!course || !lesson || segments.length === 0) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box">
            <p>Lesson or segments not found.</p>
            <Link to="/instructor/dashboard" className="student-back-link">
              ◂ Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const activeSegment = segments[activeIndex] || segments[0];
  const check = evaluateSegmentChecklist(activeSegment);
  const words = countWords(activeSegment.text);
  const mins = estimateMinutes(words);
  const options = [0, 1, 2, 3].map((i) => activeSegment.checkin?.options?.[i] || '');
  const keyPoints = normalizeEditableKeyPoints(activeSegment.keyPoints);
  const flashcards = normalizeEditableFlashcards(activeSegment.flashcards);

  const updateSegmentField = (patch) => {
    setSegments((prev) =>
      prev.map((seg, i) => (i === activeIndex ? { ...seg, ...patch } : seg))
    );
    setToastMessage('');
    setErrorMessage('');
  };

  const handleAddKeyPoint = () => {
    updateSegmentField({
      keyPoints: [...keyPoints, { summary: '', detail: '' }],
    });
  };

  const handleUpdateKeyPoint = (kpIndex, patch) => {
    const next = keyPoints.map((kp, idx) =>
      idx === kpIndex ? { ...kp, ...patch } : kp
    );
    updateSegmentField({ keyPoints: next });
  };

  const handleRemoveKeyPoint = (kpIndex) => {
    const next = keyPoints.filter((_, idx) => idx !== kpIndex);
    updateSegmentField({ keyPoints: next });
  };

  const handleAddFlashcard = () => {
    updateSegmentField({
      flashcards: [...flashcards, { front: '', back: '' }],
    });
  };

  const handleUpdateFlashcard = (cardIndex, patch) => {
    const next = flashcards.map((card, idx) =>
      idx === cardIndex ? { ...card, ...patch } : card
    );
    updateSegmentField({ flashcards: next });
  };

  const handleRemoveFlashcard = (cardIndex) => {
    const next = flashcards.filter((_, idx) => idx !== cardIndex);
    updateSegmentField({ flashcards: next });
  };

  const updateCheckinField = (patch) => {
    setSegments((prev) =>
      prev.map((seg, i) =>
        i === activeIndex
          ? { ...seg, checkin: { ...seg.checkin, ...patch } }
          : seg
      )
    );
    setToastMessage('');
    setErrorMessage('');
  };

  const updateCheckinOption = (optIndex, value) => {
    setSegments((prev) =>
      prev.map((seg, i) => {
        if (i !== activeIndex) return seg;
        const nextOptions = [0, 1, 2, 3].map((idx) =>
          idx === optIndex ? value : seg.checkin?.options?.[idx] || ''
        );
        return {
          ...seg,
          checkin: { ...seg.checkin, options: nextOptions },
        };
      })
    );
    setToastMessage('');
    setErrorMessage('');
  };

  const handleSaveDraft = async () => {
    const validationMsg = validateEditorSegments(segments);
    if (validationMsg) {
      return setErrorMessage(validationMsg);
    }

    const cleanedSegments = sanitizeSegmentsForSave(segments);
    setSaving(true);
    setErrorMessage('');
    try {
      await updateLessonSegments(course.id, lesson.id, cleanedSegments, lessonStatus);
      setSegments(cleanedSegments);
      setToastMessage('Draft changes saved.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishLesson = async () => {
    if (!readinessSummary.allPassed) return;
    const validationMsg = validateEditorSegments(segments);
    if (validationMsg) {
      return setErrorMessage(validationMsg);
    }

    const cleanedSegments = sanitizeSegmentsForSave(segments);
    setSaving(true);
    setErrorMessage('');
    try {
      await updateLessonSegments(course.id, lesson.id, cleanedSegments, 'published');
      setSegments(cleanedSegments);
      setLessonStatus('published');
      setToastMessage(`${lesson.title} is now Published.`);
    } catch (err) {
      setErrorMessage(err.message || 'Could not publish lesson.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to={`/instructor/courses/${course.id}`} className="student-back-link">
            ◂ Back to {course.title} Lessons
          </Link>
        </div>

        {toastMessage && (
          <div
            className="student-feedback-banner student-feedback-banner--right"
            role="status"
            aria-live="polite"
          >
            ✓ {toastMessage}
          </div>
        )}

        {errorMessage && (
          <div className="step-auth-alert" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="inst-review-layout">
          <section className="inst-editor-card" aria-label="Active segment editor">
            <div className="inst-pane__header-row">
              <div>
                <span className="student-eyebrow">
                  Segment {activeSegment.number} of {segments.length}
                </span>
                <h2 className="student-h2">{activeSegment.title}</h2>
              </div>
              <span className="student-step-counter">
                ~{mins} min · {words} words (target ~250)
              </span>
            </div>

            <div className="inst-field">
              <label htmlFor="seg-title" className="inst-label">
                Segment Title *
              </label>
              <input
                id="seg-title"
                type="text"
                className="inst-input"
                value={activeSegment.title}
                onChange={(e) => updateSegmentField({ title: e.target.value })}
              />
            </div>

            <div className="inst-field">
              <label htmlFor="seg-text" className="inst-label">
                Lesson Transcript / Reading Text *
              </label>
              <textarea
                id="seg-text"
                rows={5}
                className="inst-textarea"
                value={activeSegment.text}
                onChange={(e) => updateSegmentField({ text: e.target.value })}
              />
            </div>

            <div className="inst-field">
              <label htmlFor="seg-alt" className="inst-label">
                Visual Concept Map Alt Text *
              </label>
              <input
                id="seg-alt"
                type="text"
                className="inst-input"
                value={activeSegment.visualAltText || ''}
                onChange={(e) =>
                  updateSegmentField({ visualAltText: e.target.value })
                }
              />
            </div>

            <div className="inst-question-builder">
              <div className="inst-pane__header-row">
                <span className="student-eyebrow">Expandable Key Points</span>
                <button
                  type="button"
                  className="student-soft-btn"
                  onClick={handleAddKeyPoint}
                >
                  + Add Key Point
                </button>
              </div>

              {keyPoints.length === 0 ? (
                <p className="student-subtitle" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
                  No custom key points added for this segment yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1rem' }}>
                  {keyPoints.map((kp, kpIdx) => (
                    <div
                      key={`kp-${kpIdx}`}
                      style={{
                        padding: '0.9rem',
                        borderRadius: '10px',
                        border: '1px solid var(--surface-border)',
                        background: 'var(--page-bg)',
                      }}
                    >
                      <div className="inst-pane__header-row" style={{ marginBottom: '0.6rem' }}>
                        <strong style={{ fontSize: '0.9rem' }}>Key Point {kpIdx + 1}</strong>
                        <button
                          type="button"
                          className="student-ghost-btn student-ghost-btn--sm"
                          onClick={() => handleRemoveKeyPoint(kpIdx)}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="inst-field">
                        <label htmlFor={`seg-kp-summary-${kpIdx}`} className="inst-label">
                          Summary
                        </label>
                        <input
                          id={`seg-kp-summary-${kpIdx}`}
                          type="text"
                          className="inst-input"
                          placeholder="Short key-point heading..."
                          value={kp.summary}
                          onChange={(e) =>
                            handleUpdateKeyPoint(kpIdx, { summary: e.target.value })
                          }
                        />
                      </div>

                      <div className="inst-field" style={{ marginBottom: 0 }}>
                        <label htmlFor={`seg-kp-detail-${kpIdx}`} className="inst-label">
                          Expandable Detail
                        </label>
                        <textarea
                          id={`seg-kp-detail-${kpIdx}`}
                          rows={2}
                          className="inst-textarea"
                          style={{ minHeight: '72px' }}
                          placeholder="Detailed explanation shown when expanded..."
                          value={kp.detail}
                          onChange={(e) =>
                            handleUpdateKeyPoint(kpIdx, { detail: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="inst-question-builder">
              <div className="inst-pane__header-row">
                <span className="student-eyebrow">Segment Flashcards</span>
                <button
                  type="button"
                  className="student-soft-btn"
                  onClick={handleAddFlashcard}
                >
                  + Add Flashcard
                </button>
              </div>

              {flashcards.length === 0 ? (
                <p className="student-subtitle" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
                  No custom flashcards added for this segment yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1rem' }}>
                  {flashcards.map((card, cardIdx) => (
                    <div
                      key={`fc-${cardIdx}`}
                      style={{
                        padding: '0.9rem',
                        borderRadius: '10px',
                        border: '1px solid var(--surface-border)',
                        background: 'var(--page-bg)',
                      }}
                    >
                      <div className="inst-pane__header-row" style={{ marginBottom: '0.6rem' }}>
                        <strong style={{ fontSize: '0.9rem' }}>Flashcard {cardIdx + 1}</strong>
                        <button
                          type="button"
                          className="student-ghost-btn student-ghost-btn--sm"
                          onClick={() => handleRemoveFlashcard(cardIdx)}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="inst-editor-row">
                        <div className="inst-field" style={{ marginBottom: 0 }}>
                          <label htmlFor={`seg-fc-front-${cardIdx}`} className="inst-label">
                            Front (Prompt / Term)
                          </label>
                          <input
                            id={`seg-fc-front-${cardIdx}`}
                            type="text"
                            className="inst-input"
                            placeholder="Term or question..."
                            value={card.front}
                            onChange={(e) =>
                              handleUpdateFlashcard(cardIdx, { front: e.target.value })
                            }
                          />
                        </div>

                        <div className="inst-field" style={{ marginBottom: 0 }}>
                          <label htmlFor={`seg-fc-back-${cardIdx}`} className="inst-label">
                            Back (Answer / Definition)
                          </label>
                          <input
                            id={`seg-fc-back-${cardIdx}`}
                            type="text"
                            className="inst-input"
                            placeholder="Definition or explanation..."
                            value={card.back}
                            onChange={(e) =>
                              handleUpdateFlashcard(cardIdx, { back: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="inst-question-builder">
              <span className="student-eyebrow">Check-in Question Builder</span>

              <div className="inst-field">
                <label htmlFor="seg-q" className="inst-label">
                  Question Prompt *
                </label>
                <input
                  id="seg-q"
                  type="text"
                  className="inst-input"
                  placeholder="Enter 1 single-select comprehension question..."
                  value={activeSegment.checkin?.prompt || ''}
                  onChange={(e) =>
                    updateCheckinField({ prompt: e.target.value })
                  }
                />
              </div>

              <div className="inst-options-grid">
                {['Option A', 'Option B', 'Option C', 'Option D'].map(
                  (optLabel, idx) => (
                    <div key={optLabel} className="inst-field">
                      <label htmlFor={`seg-opt-${idx}`} className="inst-label">
                        {optLabel} {idx < 2 ? '*' : ''}
                      </label>
                      <input
                        id={`seg-opt-${idx}`}
                        type="text"
                        className="inst-input"
                        value={options[idx]}
                        onChange={(e) => updateCheckinOption(idx, e.target.value)}
                      />
                    </div>
                  )
                )}
              </div>

              <div className="inst-editor-row">
                <div className="inst-field">
                  <label htmlFor="seg-correct" className="inst-label">
                    Correct Option
                  </label>
                  <select
                    id="seg-correct"
                    className="inst-input"
                    value={activeSegment.checkin?.correctIndex ?? 0}
                    onChange={(e) =>
                      updateCheckinField({
                        correctIndex: Number(e.target.value),
                      })
                    }
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>

                <div className="inst-field">
                  <label htmlFor="seg-fb-right" className="inst-label">
                    Inline Feedback (when correct)
                  </label>
                  <input
                    id="seg-fb-right"
                    type="text"
                    className="inst-input"
                    placeholder="e.g., Correct! Semantic encoding builds stronger links."
                    value={activeSegment.checkin?.feedbackRight || ''}
                    onChange={(e) =>
                      updateCheckinField({
                        feedbackRight: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="inst-mini-checks">
              <span className="inst-mini-check inst-mini-check--pass">
                ✓ Captions present
              </span>
              <span
                className={`inst-mini-check ${
                  check.altTextAdded
                    ? 'inst-mini-check--pass'
                    : 'inst-mini-check--pending'
                }`}
              >
                {check.altTextAdded ? '✓ Alt text added' : '○ Alt text needed'}
              </span>
              <span
                className={`inst-mini-check ${
                  check.questionAdded
                    ? 'inst-mini-check--pass'
                    : 'inst-mini-check--pending'
                }`}
              >
                {check.questionAdded ? '✓ Question added' : '○ Question needed'}
              </span>
            </div>

            <div className="student-player-footer">
              <button
                type="button"
                className="student-ghost-btn student-ghost-btn--sm"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              >
                ◂ Previous Segment
              </button>

              <button
                type="button"
                className="student-ghost-btn student-ghost-btn--sm"
                disabled={activeIndex >= segments.length - 1}
                onClick={() =>
                  setActiveIndex((i) => Math.min(segments.length - 1, i + 1))
                }
              >
                Next Segment ▸
              </button>
            </div>
          </section>

          <aside className="inst-sidebar-card" aria-labelledby="checklist-heading">
            <h2 id="checklist-heading" className="student-h2">
              Accessibility &amp; Publish Checklist
            </h2>

            <span className="student-step-counter">
              {readinessSummary.readyCount} of {segments.length} segments ready
            </span>

            <ul className="inst-checklist" role="list">
              <li className="inst-checklist__item inst-checklist__item--pass">
                <span>✓ Captions present on all segments</span>
              </li>

              <li
                className={`inst-checklist__item ${
                  readinessSummary.altTextAll
                    ? 'inst-checklist__item--pass'
                    : 'inst-checklist__item--warn'
                }`}
              >
                <span>
                  {readinessSummary.altTextAll
                    ? '✓ Alt text added to visual summaries'
                    : '○ Alt text missing on 1+ segments'}
                </span>
              </li>

              <li
                className={`inst-checklist__item ${
                  readinessSummary.questionsAll
                    ? 'inst-checklist__item--pass'
                    : 'inst-checklist__item--warn'
                }`}
              >
                <span>
                  {readinessSummary.questionsAll
                    ? '✓ Check-in question added to all segments'
                    : '○ Check-in question missing on 1+ segments'}
                </span>
              </li>
            </ul>

            <p
              id="publish-lesson-hint"
              className="student-subtitle"
              style={{ fontSize: '0.86rem' }}
            >
              {readinessSummary.allPassed
                ? 'Every segment passes accessibility and check-in checks.'
                : 'Complete the remaining check-in question to unlock Publish Lesson.'}
            </p>

            <div className="inst-sidebar-card__actions">
              <button
                type="button"
                className="student-primary-btn"
                style={{ width: '100%' }}
                disabled={!readinessSummary.allPassed || saving}
                aria-describedby="publish-lesson-hint"
                onClick={handlePublishLesson}
              >
                {saving
                  ? 'Saving...'
                  : lessonStatus === 'published'
                  ? '✓ Update Published Lesson'
                  : 'Publish Lesson'}
              </button>

              <button
                type="button"
                className="student-ghost-btn"
                style={{ width: '100%' }}
                disabled={saving}
                onClick={handleSaveDraft}
              >
                Save Draft
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}