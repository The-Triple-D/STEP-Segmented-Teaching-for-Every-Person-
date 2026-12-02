import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getActiveCourses,
  getLessonProgress,
  getStudentState,
  syncCoursesFromBackend,
  updateStudentState,
} from '../context/studentStore';
import '../styles/student.css';

export default function LessonList() {
  const { courseId, moduleId } = useParams();
  const navigate = useNavigate();

  const [studentState, setStudentState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());
  const [loading, setLoading] = useState(() => getActiveCourses().length === 0);
  const [expandedId, setExpandedId] = useState(null);

  // Flashcards Modal State
  const [flashcardModal, setFlashcardModal] = useState(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    syncCoursesFromBackend(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setCourses(loaded);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!flashcardModal) return undefined;
    const total = flashcardModal.cards.length;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setFlashcardModal(null);
      } else if (e.key === 'ArrowRight') {
        setIsFlipped(false);
        setCardIndex((idx) => (idx + 1) % total);
      } else if (e.key === 'ArrowLeft') {
        setIsFlipped(false);
        setCardIndex((idx) => (idx - 1 + total) % total);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [flashcardModal]);

  const course = courses.find((c) => c.id === courseId) || courses[0];
  const lessons = course?.lessons || course?.modules || [];
  const activeLesson = lessons.find((m) => m.id === moduleId) || lessons[0];

  if (loading && !activeLesson) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box" role="status">
            Loading lesson segments...
          </div>
        </main>
      </div>
    );
  }

  if (!course || !activeLesson) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <Link to="/courses" className="student-back-link">
            ◂ Back to My Courses
          </Link>
          <p className="student-subtitle">No lessons found for this course.</p>
        </main>
      </div>
    );
  }

  const segments = activeLesson.segments || [];
  const { completedCount, totalCount } = getLessonProgress(
    activeLesson,
    studentState.completedSegmentIds
  );

  const firstIncomplete = segments.find(
    (s) => !studentState.completedSegmentIds.includes(s.id)
  );
  const currentSegmentId = firstIncomplete ? firstIncomplete.id : segments[0]?.id;

  const handleStartSegment = (e, segmentId) => {
    e.stopPropagation();
    const updated = updateStudentState((prev) => ({
      ...prev,
      resume: {
        ...prev.resume,
        courseId: course.id,
        segmentId,
      },
    }));
    setStudentState(updated);
    navigate(`/lessons/${segmentId}`);
  };

  const openFlashcards = (e, seg) => {
    e.stopPropagation();
    const cards =
      Array.isArray(seg.flashcards) && seg.flashcards.length > 0
        ? seg.flashcards
        : [
            {
              front: seg.title,
              back: seg.conciseText || seg.text,
            },
          ];
    setCardIndex(0);
    setIsFlipped(false);
    setFlashcardModal({
      segmentTitle: seg.title,
      cards,
    });
  };

  const activeCard = flashcardModal?.cards?.[cardIndex];

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link to={`/courses/${course.id}`} className="student-back-link">
            ◂ Back to {course.title} Lessons
          </Link>
          <span className="student-step-counter">
            {completedCount} of {totalCount} segments complete
          </span>
        </div>

        {/* All-segments Progress Ribbon (only shown for multi-segment lessons) */}
        {segments.length > 1 && (
          <section className="student-ribbon-box" aria-label="Lesson progress ribbon">
            <div className="student-ribbon" role="list">
              {segments.map((seg) => {
                const isDone = studentState.completedSegmentIds.includes(seg.id);
                const isCurrent = seg.id === currentSegmentId;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    role="listitem"
                    className={`student-ribbon__chip ${
                      isDone
                        ? 'student-ribbon__chip--done'
                        : isCurrent
                        ? 'student-ribbon__chip--current'
                        : ''
                    }`}
                    aria-label={`Segment ${seg.number}: ${seg.title} (${
                      isDone ? 'completed' : isCurrent ? 'current' : 'upcoming'
                    })`}
                    onClick={() => navigate(`/lessons/${seg.id}`)}
                  >
                    {isDone ? '✓' : seg.number}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Segment Rows */}
        <section className="student-segment-list" aria-label="Lesson segments">
          {segments.map((seg) => {
            const isDone = studentState.completedSegmentIds.includes(seg.id);
            const isCurrent = seg.id === currentSegmentId;
            const isExpanded = expandedId === seg.id;
            const cardCount = Array.isArray(seg.flashcards) ? seg.flashcards.length : 0;

            return (
              <article
                key={seg.id}
                className={`student-segment-row ${
                  isDone
                    ? 'student-segment-row--done'
                    : isCurrent
                    ? 'student-segment-row--current'
                    : ''
                }`}
              >
                <div
                  className="student-segment-row__header"
                  onClick={() => setExpandedId(isExpanded ? null : seg.id)}
                >
                  <div className="student-segment-row__left">
                    <span
                      className={`student-segment-badge ${
                        isDone
                          ? 'student-segment-badge--done'
                          : isCurrent
                          ? 'student-segment-badge--current'
                          : ''
                      }`}
                      aria-hidden="true"
                    >
                      {isDone ? '✓' : seg.number}
                    </span>

                    <div>
                      <div className="student-segment-row__title">{seg.title}</div>
                      <div className="student-segment-row__meta">
                        ~{seg.durationMin} min
                      </div>
                    </div>
                  </div>

                  <div className="student-segment-row__right">
                    <button
                      type="button"
                      className={
                        isCurrent
                          ? 'student-primary-btn student-primary-btn--sm'
                          : 'student-soft-btn'
                      }
                      onClick={(e) => handleStartSegment(e, seg.id)}
                    >
                      {isDone ? 'Review' : 'Start'}
                    </button>

                    <button
                      type="button"
                      className="student-expand-btn"
                      aria-expanded={isExpanded}
                      aria-label={`Key points and extras for ${seg.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedId(isExpanded ? null : seg.id);
                      }}
                    >
                      {isExpanded ? '▴' : '▾'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="student-segment-row__details">
                    <div className="student-segment-row__kp-label">
                      Key Points (click any point to expand details):
                    </div>

                    <div className="student-kp-list">
                      {(seg.keyPoints || []).map((kp, i) => {
                        const summary = typeof kp === 'string' ? kp : kp.summary;
                        const detail = typeof kp === 'string' ? null : kp.detail;
                        return (
                          <details key={i} className="student-kp-item">
                            <summary className="student-kp-item__summary">
                              <span>{summary}</span>
                            </summary>
                            {detail && (
                              <p className="student-kp-item__detail">{detail}</p>
                            )}
                          </details>
                        );
                      })}
                    </div>

                    <div className="student-segment-row__extras">
                      <button
                        type="button"
                        className="student-chip-btn student-chip-btn--xs"
                        onClick={(e) => openFlashcards(e, seg)}
                      >
                        Flashcards ({cardCount})
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </main>

      {/* Flashcards Modal Dialog */}
      {flashcardModal && activeCard && (
        <div
          className="student-modal-backdrop"
          role="presentation"
          onClick={() => setFlashcardModal(null)}
        >
          <div
            className="student-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="flashcard-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="student-modal-card__header">
              <div>
                <h2 id="flashcard-modal-title" className="student-h2">
                  {flashcardModal.segmentTitle}
                </h2>
                <span className="student-modal-card__sub">
                  Card {cardIndex + 1} of {flashcardModal.cards.length} · Click card to flip
                </span>
              </div>

              <button
                type="button"
                className="student-modal-close"
                aria-label="Close flashcards"
                onClick={() => setFlashcardModal(null)}
              >
                ✕
              </button>
            </div>

            {flashcardModal.cards.length > 1 && (
              <div className="student-flashcard-dots" role="tablist" aria-label="Select flashcard">
                {flashcardModal.cards.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === cardIndex}
                    aria-label={`Card ${idx + 1}`}
                    className={`student-flashcard-dot ${
                      idx === cardIndex ? 'student-flashcard-dot--active' : ''
                    }`}
                    onClick={() => {
                      setIsFlipped(false);
                      setCardIndex(idx);
                    }}
                  />
                ))}
              </div>
            )}

            <div
              className={`student-flashcard-face ${
                isFlipped ? 'student-flashcard-face--back' : ''
              }`}
              role="button"
              tabIndex={0}
              aria-label={
                isFlipped
                  ? 'Showing answer. Click to show question.'
                  : 'Showing question. Click to show answer.'
              }
              onClick={() => setIsFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsFlipped((f) => !f);
                }
              }}
            >
              <div className="student-flashcard-face__top">
                <span className="student-flashcard-pill">
                  {isFlipped ? 'Answer' : 'Question'}
                </span>
                <span className="student-flashcard-hint">
                  {isFlipped ? 'Show question' : 'Show answer'}
                </span>
              </div>

              <div className="student-flashcard-face__body">
                <p className="student-flashcard-face__text">
                  {isFlipped ? activeCard.back : activeCard.front}
                </p>
              </div>
            </div>

            <div className="student-modal-card__footer">
              <button
                type="button"
                className="student-ghost-btn student-ghost-btn--sm"
                disabled={flashcardModal.cards.length <= 1}
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex(
                    (idx) =>
                      (idx - 1 + flashcardModal.cards.length) %
                      flashcardModal.cards.length
                  );
                }}
              >
                ◂ Previous
              </button>

              <button
                type="button"
                className="student-soft-btn"
                onClick={() => setIsFlipped((f) => !f)}
              >
                Flip Card
              </button>

              <button
                type="button"
                className="student-primary-btn student-primary-btn--sm"
                disabled={flashcardModal.cards.length <= 1}
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex((idx) => (idx + 1) % flashcardModal.cards.length);
                }}
              >
                Next ▸
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}