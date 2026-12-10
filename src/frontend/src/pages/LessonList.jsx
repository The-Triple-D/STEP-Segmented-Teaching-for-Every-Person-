import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { usePreferences } from '../context/usePreferences.js';
import {
  getActiveCourses,
  getLessonProgress,
  getStudentState,
  syncCoursesFromBackend,
  syncProgressFromBackend,
  updateStudentState,
} from '../context/studentStore';
import '../styles/student.css';

function cleanFlashcardLabel(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isBrokenFlashcardString(raw) {
  const cleaned = cleanFlashcardLabel(raw);
  if (!cleaned) return true;
  if (/\.\.\.$/.test(cleaned)) return true;
  if (cleaned.length >= 120 && !/[.!?]["')\]]*$/.test(cleaned)) return true;
  return false;
}

function splitSentences(raw) {
  const cleaned = cleanFlashcardLabel(raw);
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+(?:[.!?]+|$)/g);
  return (matches || []).map((s) => s.trim()).filter(Boolean);
}

function buildShortPrompt(sourceText, segmentLabel, index) {
  const cleaned = cleanFlashcardLabel(sourceText).replace(/[.!?]+$/, '');
  const words = cleaned.split(/\s+/).filter(Boolean);
  const stop = new Set([
    'when', 'we', 'say', 'the', 'of', 'a', 'an', 'and', 'or', 'to', 'in', 'is', 'are',
    'this', 'that', 'it', 'for', 'on', 'with', 'as', 'be', 'by', 'from', 'there', 'these',
  ]);
  const keywords = words.filter((w) => !stop.has(w.toLowerCase()));
  const topic = (keywords.length >= 2 ? keywords.slice(0, 4) : words.slice(0, 4)).join(' ') || `Concept ${index + 1}`;
  return `What does ${segmentLabel} explain about ${topic}?`;
}

function buildCardsFromSegment(seg) {
  const segLabel = `Segment ${seg?.number || 1}`;
  const rawCards = Array.isArray(seg?.flashcards) ? seg.flashcards : [];
  const validCards = rawCards
    .map((c) => ({
      front: cleanFlashcardLabel(c?.front),
      back: cleanFlashcardLabel(c?.back),
    }))
    .filter(
      (c) =>
        c.front &&
        c.back &&
        c.front.toLowerCase() !== c.back.toLowerCase() &&
        !c.back.toLowerCase().includes(c.front.toLowerCase().slice(0, 45)) &&
        !isBrokenFlashcardString(c.front) &&
        !isBrokenFlashcardString(c.back)
    );

  if (validCards.length > 0) {
    return validCards;
  }

  const fullText = cleanFlashcardLabel(seg?.text);
  const sentences = splitSentences(fullText);
  const keyPoints = Array.isArray(seg?.keyPoints) ? seg.keyPoints : [];
  const built = [];

  if (keyPoints.length > 0) {
    keyPoints.forEach((kp, idx) => {
      const summary = cleanFlashcardLabel(typeof kp === 'string' ? kp : kp?.summary);
      const detail = cleanFlashcardLabel(typeof kp === 'string' ? '' : kp?.detail);
      const fallbackSentence =
        sentences[idx] || sentences[idx % Math.max(1, sentences.length)] || '';
      const back = !isBrokenFlashcardString(detail)
        ? detail
        : !isBrokenFlashcardString(fallbackSentence)
          ? fallbackSentence
          : !isBrokenFlashcardString(summary)
            ? summary
            : '';

      if (!back) return;

      const front = buildShortPrompt(!isBrokenFlashcardString(summary) ? summary : back, segLabel, idx);
      if (front.toLowerCase() !== back.toLowerCase()) {
        built.push({ front, back });
      }
    });
  }

  if (built.length === 0 && sentences.length > 0) {
    sentences.slice(0, 3).forEach((sentence, idx) => {
      const next = sentences[idx + 1] || '';
      const back =
        next && sentence.length < 110 ? `${sentence} ${next}`.trim() : sentence;
      const front = buildShortPrompt(sentence, segLabel, idx);
      if (front.toLowerCase() !== back.toLowerCase()) {
        built.push({ front, back });
      }
    });
  }

  if (built.length === 0) {
    built.push({
      front: `What are the main takeaways from ${segLabel}?`,
      back: fullText || cleanFlashcardLabel(seg?.conciseText) || 'No details available.',
    });
  }

  return built;
}

export default function LessonList() {
  const { courseId, moduleId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const lowStim = Boolean(preferences?.lowStimulation);

  const [studentState, setStudentState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());
  const [loading, setLoading] = useState(() => getActiveCourses().length === 0);
  const [expandedId, setExpandedId] = useState(null);

  const [flashcardModal, setFlashcardModal] = useState(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const tasks = [
      syncCoursesFromBackend(controller.signal).then((loaded) => {
        if (!controller.signal.aborted) setCourses(loaded);
      }),
    ];

    if (user?.id && user?.isStudent) {
      tasks.push(
        syncProgressFromBackend(user.id, controller.signal).then(({ state: nextState }) => {
          if (!controller.signal.aborted) setStudentState(nextState);
        })
      );
    }

    Promise.allSettled(tasks).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [user?.id, user?.isStudent]);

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

  const course = courses.find((c) => c.id === courseId);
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
          <div className="student-breadcrumb-bar">
            <Link to="/courses" className="student-back-link">
              ◂ Back to My Courses
            </Link>
          </div>
          <div className="student-empty-box">
            No lessons found for this course.
          </div>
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
    const cards = buildCardsFromSegment(seg);
    const cleanHeaderTitle = isBrokenFlashcardString(seg.title)
      ? `Segment ${seg.number || ''}`.trim()
      : cleanFlashcardLabel(seg.title);

    setCardIndex(0);
    setIsFlipped(false);
    setFlashcardModal({
      segmentTitle: cleanHeaderTitle,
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
          {totalCount > 0 && (
            <span className="student-step-counter">
              {completedCount} of {totalCount} segments complete
            </span>
          )}
        </div>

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

        {segments.length === 0 ? (
          <div className="student-empty-box">
            No segments have been added to this lesson yet.
          </div>
        ) : (
          <section className="student-segment-list" aria-label="Lesson segments">
            {segments.map((seg) => {
              const isDone = studentState.completedSegmentIds.includes(seg.id);
              const isCurrent = seg.id === currentSegmentId;
              const isExpanded = expandedId === seg.id;
              const cardCount = buildCardsFromSegment(seg).length;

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
                        {(seg.keyPoints || []).map((kp, kpIdx) => {
                          const summary = typeof kp === 'string' ? kp : kp.summary;
                          const detail =
                            typeof kp === 'string'
                              ? null
                              : String(kp?.detail || '').trim() || null;
                          return (
                            <details
                              key={`${seg.id}-kp-${kpIdx}-${summary}`}
                              className="student-kp-item"
                            >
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
        )}

        {flashcardModal && activeCard && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="flashcard-modal-title"
            onClick={() => setFlashcardModal(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: lowStim ? 'none' : 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '680px',
                maxHeight: '88vh',
                overflowY: 'auto',
                borderRadius: '18px',
                padding: '1.5rem',
                backgroundColor: 'var(--surface-glass, #ffffff)',
                color: 'var(--page-text, #0f172a)',
                border: '1px solid var(--surface-border, rgba(148, 163, 184, 0.25))',
                boxShadow: '0 24px 48px rgba(0, 0, 0, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.1rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div>
                  <span className="student-eyebrow">
                    Flashcard {cardIndex + 1} of {flashcardModal.cards.length}
                  </span>
                  <h2 id="flashcard-modal-title" className="student-h2" style={{ margin: '0.2rem 0 0' }}>
                    {flashcardModal.segmentTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  className="student-ghost-btn student-ghost-btn--sm"
                  aria-label="Close flashcards"
                  onClick={() => setFlashcardModal(null)}
                >
                  ✕
                </button>
              </div>

              <button
                key={`${cardIndex}-${isFlipped ? 'back' : 'front'}`}
                type="button"
                aria-pressed={isFlipped}
                onClick={() => setIsFlipped((prev) => !prev)}
                className={`student-flip-card-btn ${isFlipped ? 'student-flip-card-btn--back' : ''}`}
              >
                <span
                  className="student-eyebrow"
                  style={isFlipped ? { color: '#16a34a' } : undefined}
                >
                  {isFlipped ? 'Answer / Explanation' : 'Prompt (click to flip)'}
                </span>
                <span
                  style={{
                    fontSize: '1.05rem',
                    lineHeight: 1.65,
                    whiteSpace: 'normal',
                    overflowWrap: 'anywhere',
                    wordBreak: 'normal',
                    maxHeight: '45vh',
                    overflowY: 'auto',
                  }}
                >
                  {isFlipped ? activeCard.back : activeCard.front}
                </span>
              </button>

              <div className="student-player-footer">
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
                  onClick={() => setIsFlipped((prev) => !prev)}
                >
                  {isFlipped ? 'Show Front' : 'Flip Card'}
                </button>

                <button
                  type="button"
                  className="student-ghost-btn student-ghost-btn--sm"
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
      </main>
    </div>
  );
}