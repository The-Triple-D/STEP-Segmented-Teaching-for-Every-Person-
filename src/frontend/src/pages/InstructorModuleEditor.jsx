import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  countWords,
  estimateMinutes,
  evaluateSegmentChecklist,
  findCourseAndModule,
  updateModuleSegments
} from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorModuleEditor() {
  const { courseId, moduleId } = useParams();

  const initial = useMemo(
    () => findCourseAndModule(courseId, moduleId),
    [courseId, moduleId]
  );

  const [course] = useState(initial.course);
  const [moduleTitle] = useState(initial.module.title);
  const [moduleStatus, setModuleStatus] = useState(initial.module.status);
  const [segments, setSegments] = useState(initial.module.segments);

  const [activeIndex, setActiveIndex] = useState(() => {
    const idx = initial.module.segments.findIndex(
      (s) => !evaluateSegmentChecklist(s).allPassed
    );
    return idx !== -1 ? idx : 0;
  });

  const [toastMessage, setToastMessage] = useState('');

  const activeSegment = segments[activeIndex] || segments[0];
  const check = evaluateSegmentChecklist(activeSegment);
  const words = countWords(activeSegment.text);
  const mins = estimateMinutes(words);
  const options = [0, 1, 2, 3].map((i) => activeSegment.checkin?.options?.[i] || '');

  const updateSegmentField = (patch) => {
    setSegments((prev) =>
      prev.map((seg, i) => (i === activeIndex ? { ...seg, ...patch } : seg))
    );
    setToastMessage('');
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
          checkin: { ...seg.checkin, options: nextOptions }
        };
      })
    );
    setToastMessage('');
  };

  const readinessSummary = useMemo(() => {
    const evaluations = segments.map((s) => evaluateSegmentChecklist(s));
    return {
      altTextAll: evaluations.every((e) => e.altTextAdded),
      questionsAll: evaluations.every((e) => e.questionAdded),
      readyCount: evaluations.filter((e) => e.allPassed).length,
      allPassed: evaluations.every((e) => e.allPassed)
    };
  }, [segments]);

  const handleSaveDraft = () => {
    updateModuleSegments(course.id, initial.module.id, segments, moduleStatus);
    setToastMessage('Draft changes saved.');
  };

  const handlePublishModule = () => {
    if (!readinessSummary.allPassed) return;
    updateModuleSegments(course.id, initial.module.id, segments, 'published');
    setModuleStatus('published');
    setToastMessage(`${moduleTitle} published. Students can now access it.`);
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to={`/instructor/courses/${course.id}`} className="student-back-link">
            ◂ Back to {course.title} Modules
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

        <div className="inst-review-layout">
          {/* Left Column: Single Active Segment Editor */}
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
                Segment Title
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
                Lesson Transcript / Reading Text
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

            {/* Check-in Question Builder */}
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
                        correctIndex: Number(e.target.value)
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
                        feedbackRight: e.target.value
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

          {/* Right Column: Accessibility & Publish Checklist */}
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
              id="publish-module-hint"
              className="student-subtitle"
              style={{ fontSize: '0.86rem' }}
            >
              {readinessSummary.allPassed
                ? 'Every segment passes accessibility and check-in checks.'
                : 'Complete the remaining check-in question to unlock Publish Module.'}
            </p>

            <div className="inst-sidebar-card__actions">
              <button
                type="button"
                className="student-primary-btn"
                style={{ width: '100%' }}
                disabled={!readinessSummary.allPassed}
                aria-describedby="publish-module-hint"
                onClick={handlePublishModule}
              >
                {moduleStatus === 'published'
                  ? '✓ Update Published Module'
                  : 'Publish Module'}
              </button>

              <button
                type="button"
                className="student-ghost-btn"
                style={{ width: '100%' }}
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