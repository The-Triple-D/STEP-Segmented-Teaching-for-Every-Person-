import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  findCourseAndSegment,
  getActiveCourses,
  getStudentState,
  recordSegmentCompletion,
  syncCoursesFromBackend,
  updateStudentState,
} from '../context/studentStore';
import '../styles/student.css';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function LessonPage() {
  const { segmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [studentState, setStudentState] = useState(() => getStudentState());
  const [courses, setCourses] = useState(() => getActiveCourses());
  const [loading, setLoading] = useState(() => getActiveCourses().length === 0);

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

  const { course, lesson, segment, segmentIndex } = useMemo(
    () => findCourseAndSegment(segmentId, courses),
    [segmentId, courses]
  );

  const lessonSegments = lesson?.segments || [];
  const formats = segment?.formats || ['Read', 'Listen', 'Visual'];

  const initialFormat = formats.includes(studentState.preferredFormat)
    ? studentState.preferredFormat
    : formats[0];

  const [activeFormat, setActiveFormat] = useState(initialFormat);
  const [textMode, setTextMode] = useState('full');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(1);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showTranscript, setShowTranscript] = useState(true);
  const [audioSeconds, setAudioSeconds] = useState(0);
  const totalAudioSeconds = (segment?.durationMin || 2) * 60;

  const [selectedOption, setSelectedOption] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [lessonCompleted, setLessonCompleted] = useState(false);
  const headingRef = useRef(null);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    if (!segment || !course) return;
    stopSpeech();
    const nextFmt = formats.includes(studentState.preferredFormat)
      ? studentState.preferredFormat
      : formats[0];
    setActiveFormat(nextFmt);
    setTextMode('full');
    setSelectedOption(null);
    setSubmitted(false);
    setLessonCompleted(false);
    setIsPlaying(false);
    setAudioSeconds(0);

    setStudentState(
      updateStudentState((prev) => ({
        ...prev,
        resume: {
          ...prev.resume,
          courseId: course.id,
          segmentId: segment.id,
        },
      }))
    );

    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, [segment?.id]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  useEffect(() => {
    if (studentState.lowStim && isPlaying) {
      setIsPlaying(false);
    }
  }, [studentState.lowStim, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setAudioSeconds((prev) => {
        if (prev + 1 >= totalAudioSeconds) {
          setIsPlaying(false);
          return totalAudioSeconds;
        }
        return prev + 1;
      });
    }, Math.round(1000 / speed));
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, totalAudioSeconds]);

  if (loading && !segment) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box" role="status">
            Loading lesson segment...
          </div>
        </main>
      </div>
    );
  }

  if (!segment || !course || !lesson) {
    return (
      <div className="student-page">
        <main id="main-content" className="student-container" tabIndex={-1}>
          <div className="student-empty-box">
            <p>Lesson segment not found in the database.</p>
            <Link to="/courses" className="student-back-link">
              ◂ Back to Courses
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const activeReadingText =
    textMode === 'concise' && segment.conciseText
      ? segment.conciseText
      : segment.text;

  const handleToggleTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setLiveAnnouncement('Text-to-speech is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      setLiveAnnouncement('Text-to-speech stopped.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeReadingText);
    utterance.rate = ttsSpeed;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    setLiveAnnouncement(`Reading ${textMode === 'concise' ? 'concise' : 'full'} text at ${ttsSpeed}x speed.`);
    window.speechSynthesis.speak(utterance);
  };

  const handleTtsSpeedChange = (nextRate) => {
    setTtsSpeed(nextRate);
    if (isSpeaking && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeReadingText);
      utterance.rate = nextRate;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFormatSwitch = (fmt) => {
    stopSpeech();
    setActiveFormat(fmt);
    setStudentState(updateStudentState({ preferredFormat: fmt }));
    setLiveAnnouncement(`${fmt} format selected.`);
  };

  const handlePauseAndReturn = () => {
    stopSpeech();
    setIsPlaying(false);
    updateStudentState((prev) => ({
      ...prev,
      resume: {
        courseId: course.id,
        segmentId: segment.id,
        audioSeconds,
      },
    }));
    navigate(`/courses/${course.id}/modules/${lesson.id}`);
  };

  const handleNext = () => {
    stopSpeech();
    const alreadyDone = studentState.completedSegmentIds.includes(segment.id);
    const nextCompleted = alreadyDone
      ? studentState.completedSegmentIds
      : [...studentState.completedSegmentIds, segment.id];

    const nextSegment = lessonSegments[segmentIndex + 1];

    const updated = updateStudentState((prev) => ({
      ...prev,
      completedSegmentIds: nextCompleted,
      effortPoints: alreadyDone ? prev.effortPoints : prev.effortPoints + 10,
      resume: {
        courseId: course.id,
        segmentId: nextSegment ? nextSegment.id : segment.id,
        audioSeconds: 0,
      },
    }));

    setStudentState(updated);

    if (user?.isStudent && user?.id) {
      recordSegmentCompletion(user.id, segment.id).then((res) => {
        if (res?.state) {
          setStudentState(res.state);
        }
      });
    }

    if (nextSegment) {
      setLiveAnnouncement(
        `Segment ${segment.number} complete. Segment ${nextSegment.number} of ${lessonSegments.length} is next.`
      );
      navigate(`/lessons/${nextSegment.id}`);
    } else {
      setLessonCompleted(true);
      setLiveAnnouncement('Lesson completed!');
      navigate(`/courses/${course.id}/modules/${lesson.id}`);
    }
  };

  const prevSegment = segmentIndex > 0 ? lessonSegments[segmentIndex - 1] : null;
  const isCorrect = selectedOption === segment.checkin.correctIndex;
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="student-breadcrumb-bar">
          <Link
            to={`/courses/${course.id}/modules/${lesson.id}`}
            className="student-back-link"
          >
            ◂ Back to {lesson.title}
          </Link>
        </div>

        <div className="student-player-header">
          <div className="student-player-header__top">
            <h2 ref={headingRef} tabIndex={-1} className="student-h2">
              {segment.title}
            </h2>
          </div>

          <div
            className="student-thin-progress"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={lessonSegments.length}
            aria-valuenow={segment.number}
            aria-label={`Segment ${segment.number} of ${lessonSegments.length}`}
          >
            <div
              className="student-thin-progress__fill"
              style={{ width: `${(segment.number / lessonSegments.length) * 100}%` }}
            />
          </div>

          <div className="student-format-bar" role="group" aria-label="Lesson format">
            <span className="student-format-bar__label">Format:</span>
            {['Read', 'Listen', 'Visual'].map((fmt) => {
              const available = formats.includes(fmt);
              const isActive = activeFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  disabled={!available}
                  aria-pressed={isActive}
                  className={`student-chip-btn ${isActive ? 'student-chip-btn--active' : ''}`}
                  onClick={() => handleFormatSwitch(fmt)}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>

        <section className="student-lesson-body" aria-label={`${activeFormat} lesson content`}>
          {activeFormat === 'Read' && (
            <>
              <div className="student-tts-toolbar">
                <div className="student-tts-toolbar__controls">
                  <button
                    type="button"
                    className={`student-chip-btn ${isSpeaking ? 'student-chip-btn--active' : ''}`}
                    aria-pressed={isSpeaking}
                    onClick={handleToggleTts}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="16"
                      height="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" strokeLinecap="round" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" strokeLinecap="round" />
                    </svg>
                    <span>{isSpeaking ? 'Stop listening' : 'Listen to this text'}</span>
                  </button>

                  <label className="student-speed-control" htmlFor="tts-speed-select">
                    <span>Speed:</span>
                    <select
                      id="tts-speed-select"
                      value={ttsSpeed}
                      onChange={(e) => handleTtsSpeedChange(Number(e.target.value))}
                    >
                      {SPEEDS.map((s) => (
                        <option key={s} value={s}>
                          {s}x
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {segment.conciseText && (
                  <div className="student-format-chips" role="group" aria-label="Text length version">
                    <button
                      type="button"
                      className={`student-chip-btn student-chip-btn--xs ${
                        textMode === 'full' ? 'student-chip-btn--active' : ''
                      }`}
                      aria-pressed={textMode === 'full'}
                      onClick={() => {
                        stopSpeech();
                        setTextMode('full');
                      }}
                    >
                      Full text
                    </button>
                    <button
                      type="button"
                      className={`student-chip-btn student-chip-btn--xs ${
                        textMode === 'concise' ? 'student-chip-btn--active' : ''
                      }`}
                      aria-pressed={textMode === 'concise'}
                      onClick={() => {
                        stopSpeech();
                        setTextMode('concise');
                      }}
                    >
                      Concise summary
                    </button>
                  </div>
                )}
              </div>

              <p className="student-lesson-text">{activeReadingText}</p>
            </>
          )}

          {activeFormat === 'Listen' && (
            <div className="student-audio-panel">
              <div className="student-audio-controls">
                <button
                  type="button"
                  className="student-primary-btn student-primary-btn--sm"
                  aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? '⏸ Pause' : '▶ Play'}
                </button>

                <input
                  type="range"
                  min={0}
                  max={totalAudioSeconds}
                  value={audioSeconds}
                  aria-label="Audio seek position"
                  className="student-audio-seek"
                  onChange={(e) => setAudioSeconds(Number(e.target.value))}
                />

                <span className="student-audio-time">
                  {formatTime(audioSeconds)} / {formatTime(totalAudioSeconds)}
                </span>

                <label className="student-speed-control" htmlFor="audio-speed-select">
                  <span>Speed</span>
                  <select
                    id="audio-speed-select"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                  >
                    {SPEEDS.map((s) => (
                      <option key={s} value={s}>
                        {s}x
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className={`student-chip-btn ${showTranscript ? 'student-chip-btn--active' : ''}`}
                  aria-pressed={showTranscript}
                  onClick={() => setShowTranscript((t) => !t)}
                >
                  {showTranscript ? 'Captions On' : 'Show Captions'}
                </button>
              </div>

              {showTranscript && (
                <div className="student-captions-box">
                  <span className="student-captions-box__tag">Live Captions &amp; Transcript</span>
                  <p className="student-lesson-text">{segment.text}</p>
                </div>
              )}
            </div>
          )}

          {activeFormat === 'Visual' && (
            <div className="student-visual-panel">
              <div className="student-visual-diagram" role="img" aria-label={segment.visualCaption}>
                <div className="student-diagram-node">Sensory Input</div>
                <span className="student-diagram-arrow" aria-hidden="true">→</span>
                <div className="student-diagram-node student-diagram-node--accent">
                  {segment.title}
                </div>
                <span className="student-diagram-arrow" aria-hidden="true">→</span>
                <div className="student-diagram-node">Long-Term Recall</div>
              </div>
              <p className="student-alt-text-box">
                <strong>Concept map description:</strong> {segment.visualCaption}
              </p>
            </div>
          )}
        </section>

        <section className="student-checkin-card" aria-labelledby="checkin-heading">
          <span id="checkin-heading" className="student-eyebrow">
            Check-in
          </span>

          <fieldset className="student-fieldset">
            <legend className="student-legend">Q: {segment.checkin.question}</legend>

            <div className="student-radio-list">
              {segment.checkin.options.map((opt, idx) => {
                const checked = selectedOption === idx;
                return (
                  <label
                    key={opt}
                    className={`student-radio-option ${
                      checked ? 'student-radio-option--selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name={`checkin-${segment.id}`}
                      checked={checked}
                      onChange={() => {
                        setSelectedOption(idx);
                        setSubmitted(true);
                      }}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {submitted && selectedOption !== null && (
            <div
              role="status"
              aria-live="polite"
              className={`student-feedback-banner ${
                isCorrect
                  ? 'student-feedback-banner--right'
                  : 'student-feedback-banner--wrong'
              }`}
            >
              {isCorrect ? (
                <span>✓ {segment.checkin.explanation}</span>
              ) : (
                <span>
                  Not quite — try another option above or review the lesson text, then continue when ready.
                </span>
              )}
            </div>
          )}
        </section>

        {lessonCompleted && (
          <div role="status" className="student-feedback-banner student-feedback-banner--right">
            <strong>Lesson completed!</strong> Progress is now 100%.
          </div>
        )}

        <footer className="student-player-footer">
          <button
            type="button"
            className="student-ghost-btn"
            disabled={!prevSegment}
            onClick={() => prevSegment && navigate(`/lessons/${prevSegment.id}`)}
          >
            ◂ Previous
          </button>

          <button
            type="button"
            className="student-ghost-btn"
            onClick={handlePauseAndReturn}
          >
            Pause &amp; come back later
          </button>

          <button
            type="button"
            className="student-primary-btn"
            onClick={handleNext}
          >
            {segmentIndex + 1 < lessonSegments.length ? 'Next ▸' : 'Complete Lesson ✓'}
          </button>
        </footer>

        <div className="student-sr-only" aria-live="polite">
          {liveAnnouncement}
        </div>
      </main>
    </div>
  );
}