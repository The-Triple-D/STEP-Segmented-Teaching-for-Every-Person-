import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  buildStudyCards,
  countWords,
  publishLessonToBackend,
} from '../context/instructorApi.js';
import {
  getInstructorCourses,
  syncInstructorCoursesFromBackend,
} from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorUpload() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [courses, setCourses] = useState(() => getInstructorCourses());
  const [selectedCourseId, setSelectedCourseId] = useState(
    courseId && courseId !== 'new' ? courseId : ''
  );

  const [lessonTitle, setLessonTitle] = useState('');
  const [lectureText, setLectureText] = useState('');
  const [targetLength, setTargetLength] = useState('250');
  const [breakPoints, setBreakPoints] = useState('sentence');
  const [autoGenerateQuestions, setAutoGenerateQuestions] = useState(true);
  const [selectedFileName, setSelectedFileName] = useState('');

  const [mergedIntoPrev, setMergedIntoPrev] = useState({});
  const [recapOverrides, setRecapOverrides] = useState({});
  const [editingRecapId, setEditingRecapId] = useState(null);
  const [teacherPrompts, setTeacherPrompts] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    syncInstructorCoursesFromBackend(user?.id, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setCourses(loaded);
        if (loaded.length > 0) {
          setSelectedCourseId((prev) =>
            prev && loaded.some((c) => c.id === prev) ? prev : loaded[0].id
          );
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [user?.id]);

  const cards = useMemo(() => {
    const rawCards = buildStudyCards(lectureText, Number(targetLength), breakPoints);
    const shaped = [];

    for (const card of rawCards) {
      if (mergedIntoPrev[card.id] && shaped.length > 0) {
        const prev = shaped[shaped.length - 1];
        shaped[shaped.length - 1] = {
          ...prev,
          points: [...prev.points, ...card.points],
          fullText: `${prev.fullText} ${card.fullText}`.trim(),
          wordCount: prev.wordCount + card.wordCount,
          isCutOff: card.isCutOff,
        };
      } else {
        shaped.push({ ...card });
      }
    }

    return shaped.map((card, idx) => ({
      ...card,
      index: idx + 1,
      recap: recapOverrides[card.id] ?? card.recap,
      teacherPrompt: teacherPrompts[card.id] || '',
    }));
  }, [lectureText, targetLength, breakPoints, mergedIntoPrev, recapOverrides, teacherPrompts]);

  function resetShaping(nextText) {
    setLectureText(nextText);
    setMergedIntoPrev({});
    setRecapOverrides({});
    setEditingRecapId(null);
    setTeacherPrompts({});
    setCreatedResult(null);
  }

  async function handleFileSelected(file) {
    if (!file) return;
    setError('');
    setSelectedFileName(file.name);

    if (!lessonTitle.trim()) {
      const cleanName = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      setLessonTitle(cleanName);
    }

    if (/\.(txt|md|srt|vtt)$/i.test(file.name) || file.type.startsWith('text/')) {
      try {
        const text = await file.text();
        resetShaping(text);
      } catch {
        setError('Could not read that text file. You can paste the lecture text directly below.');
      }
    } else {
      setError(
        `Selected "${file.name}". Paste the lecture transcript or PDF text below to generate ~${targetLength}-word segments.`
      );
    }
  }

  async function handleSaveAndReview(e) {
    e.preventDefault();
    setError('');

    if (!selectedCourseId) {
      return setError('No assigned course selected. Ensure a course is assigned to your account in the database.');
    }
    if (!lessonTitle.trim()) {
      return setError('Please enter a lesson title.');
    }
    if (cards.length === 0) {
      return setError('Please upload a .txt/.md file or paste lecture text first.');
    }

    const isVideo = /\.(mp4|mov|mp3|wav)$/i.test(selectedFileName);
    setSubmitting(true);

    try {
      const result = await publishLessonToBackend({
        courseId: selectedCourseId,
        lessonTitle: lessonTitle.trim(),
        sourceType: isVideo ? 'VIDEO' : 'PDF',
        sourceName: selectedFileName || `${lessonTitle.trim()}.txt`,
        cards,
        autoGenerateQuestions,
        status: 'SEGMENTS_SUGGESTED',
      });

      const refreshed = await syncInstructorCoursesFromBackend(user?.id);
      setCourses(refreshed);
      setCreatedResult(result);
    } catch (err) {
      setError(err.message || 'Unable to save lesson to the database.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link
            to={
              selectedCourseId
                ? `/instructor/courses/${selectedCourseId}`
                : '/instructor/dashboard'
            }
            className="student-back-link"
          >
            ◂ Back to Course Lessons
          </Link>
        </div>

        <form onSubmit={handleSaveAndReview} className="inst-editor-card" aria-labelledby="upload-magic-heading">
          <div>
            <h2 id="upload-magic-heading" className="student-h2">
              Upload Lecture Video or PDF Text
            </h2>
            <p className="student-subtitle" style={{ marginTop: '0.25rem' }}>
              Select one of your courses and upload a lecture - STEP splits at
              sentence boundaries (~{targetLength} words each) and extracts key recaps.
            </p>
          </div>

          <div className="inst-editor-row">
            <div className="inst-field">
              <label htmlFor="upload-course-select" className="inst-label">
                Assigned Courses
              </label>
              <select
                id="upload-course-select"
                className="inst-input"
                value={selectedCourseId}
                disabled={submitting || courses.length === 0}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setCreatedResult(null);
                  navigate(`/instructor/courses/${e.target.value}/upload`, { replace: true });
                }}
              >
                {courses.length === 0 ? (
                  <option value="">No assigned courses available</option>
                ) : (
                  courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="inst-field">
              <label htmlFor="new-lesson-title" className="inst-label">
                Lesson Title *
              </label>
              <input
                id="new-lesson-title"
                type="text"
                className="inst-input"
                placeholder="e.g., Lesson 1: Foundations of Memory"
                value={lessonTitle}
                disabled={submitting}
                onChange={(e) => setLessonTitle(e.target.value)}
                required
              />
            </div>
          </div>

          <div
            className="inst-dropzone"
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelected(file);
            }}
          >
            <strong>
              {selectedFileName
                ? `Loaded: ${selectedFileName}`
                : 'Drop lecture file here or click to browse'}
            </strong>
            <span>Supports .TXT / .MD notes &amp; transcripts, or .PDF / .MP4 metadata</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.srt,.vtt,.mp4,.mp3"
              className="student-sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
              }}
            />
          </div>

          <div className="inst-field">
            <label htmlFor="lecture-notes-input" className="inst-label">
              Lecture Text / Transcript ({countWords(lectureText)} words) *
            </label>
            <textarea
              id="lecture-notes-input"
              rows={6}
              className="inst-textarea"
              placeholder="Paste lecture transcript or PDF notes here to auto-split into ~250-word segments..."
              value={lectureText}
              disabled={submitting}
              onChange={(e) => resetShaping(e.target.value)}
            />
          </div>

          <div className="inst-parsing-panel" role="region" aria-labelledby="parsing-rules-heading">
            <h3 id="parsing-rules-heading" className="inst-parsing-panel__title">
              Parsing Rules
            </h3>

            <div className="inst-editor-row">
              <div className="inst-field">
                <label htmlFor="target-length-select" className="inst-label">
                  Target segment length
                </label>
                <select
                  id="target-length-select"
                  className="inst-input"
                  value={targetLength}
                  onChange={(e) => {
                    setTargetLength(e.target.value);
                    setMergedIntoPrev({});
                  }}
                >
                  <option value="250">~250 words (Recommended)</option>
                  <option value="180">~180 words (Shorter bursts)</option>
                  <option value="300">~300 words (Extended)</option>
                </select>
              </div>

              <div className="inst-field">
                <label htmlFor="break-points-select" className="inst-label">
                  Break points
                </label>
                <select
                  id="break-points-select"
                  className="inst-input"
                  value={breakPoints}
                  onChange={(e) => {
                    setBreakPoints(e.target.value);
                    setMergedIntoPrev({});
                  }}
                >
                  <option value="sentence">End of sentence (Recommended)</option>
                  <option value="paragraph">End of paragraph</option>
                  <option value="topic">Topic transition</option>
                </select>
              </div>
            </div>

            <label className="inst-checkbox-row" htmlFor="auto-checkin-checkbox">
              <input
                id="auto-checkin-checkbox"
                type="checkbox"
                checked={autoGenerateQuestions}
                onChange={(e) => setAutoGenerateQuestions(e.target.checked)}
              />
              <span>Auto-generate draft check-in questions</span>
            </label>
          </div>

          {error && (
            <div role="alert" className="step-auth-alert">
              {error}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="submit"
              className="student-primary-btn"
              disabled={submitting || cards.length === 0 || !selectedCourseId}
            >
              {submitting
                ? 'Saving Lesson...'
                : `Save ${cards.length} Suggested Segments`}
            </button>

            {lectureText && (
              <button
                type="button"
                className="student-ghost-btn"
                disabled={submitting}
                onClick={() => {
                  setSelectedFileName('');
                  setError('');
                  resetShaping('');
                }}
              >
                Clear Text
              </button>
            )}
          </div>
        </form>

        {createdResult && (
          <div className="inst-success-box" role="status" style={{ marginTop: '1.25rem' }}>
            <div>
              <strong>
                Saved "{createdResult.lessonTitle}" ({createdResult.segmentCount} segments).
              </strong>
              <p className="student-subtitle" style={{ marginTop: '0.25rem' }}>
                Review break points, edit check-in questions, and publish when ready.
              </p>
            </div>

            <button
              type="button"
              className="student-primary-btn"
              onClick={() =>
                navigate(
                  `/instructor/courses/${createdResult.courseId}/modules/${createdResult.lessonId}/edit`
                )
              }
            >
              Review &amp; Publish Segments ▸
            </button>
          </div>
        )}

        {cards.length > 0 && (
          <section className="student-section" aria-labelledby="preview-cards-heading">
            <div className="student-section__header">
              <h2 id="preview-cards-heading" className="student-h2">
                Suggested Segments Preview ({cards.length})
              </h2>
            </div>

            <div className="student-course-list">
              {cards.map((card) => {
                const isEditingRecap = editingRecapId === card.id;
                return (
                  <article key={card.id} className="inst-editor-card">
                    <div className="inst-pane__header-row">
                      <div>
                        <span className="student-eyebrow">
                          Segment {card.index} · {card.wordCount} words · ~{card.estimatedMinutes} min
                        </span>
                        {isEditingRecap ? (
                          <input
                            type="text"
                            className="inst-input"
                            value={card.recap}
                            onChange={(e) =>
                              setRecapOverrides((prev) => ({
                                ...prev,
                                [card.id]: e.target.value,
                              }))
                            }
                          />
                        ) : (
                          <h3 className="student-h2" style={{ fontSize: '1.05rem' }}>
                            Key Recap: {card.recap}
                          </h3>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="student-ghost-btn student-ghost-btn--sm"
                          onClick={() =>
                            setEditingRecapId(isEditingRecap ? null : card.id)
                          }
                        >
                          {isEditingRecap ? 'Done' : 'Edit Recap'}
                        </button>

                        {card.index > 1 && (
                          <button
                            type="button"
                            className="student-ghost-btn student-ghost-btn--sm"
                            onClick={() =>
                              setMergedIntoPrev((prev) => ({ ...prev, [card.id]: true }))
                            }
                          >
                            Merge with Previous
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="student-lesson-text">{card.fullText}</p>

                    <div className="inst-field">
                      <label htmlFor={`prompt-${card.id}`} className="inst-label">
                        Custom Check-in Question Prompt (optional)
                      </label>
                      <input
                        id={`prompt-${card.id}`}
                        type="text"
                        className="inst-input"
                        placeholder="Leave blank to auto-draft from the key recap..."
                        value={teacherPrompts[card.id] || ''}
                        onChange={(e) =>
                          setTeacherPrompts((prev) => ({
                            ...prev,
                            [card.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}