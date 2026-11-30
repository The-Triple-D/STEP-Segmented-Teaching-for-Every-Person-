import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  completeSegment,
  findCourseAndSegment,
  getDisplayPrefs,
  getStudentState,
  saveResumePosition,
  updateDisplayPrefs
} from '../context/studentStore';

const PLAYBACK_SPEEDS = [0.8, 1, 1.25, 1.5];

export default function LessonPage() {
  const { segmentId } = useParams();
  const navigate = useNavigate();

  const { course, module, segment, segmentIndex } = useMemo(
    () => findCourseAndSegment(segmentId),
    [segmentId]
  );

  const [state, setState] = useState(() => getStudentState());
  const [prefs, setPrefs] = useState(() => getDisplayPrefs());
  const activeFormat = prefs.preferredFormat || 'Read';

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [transcriptFilter, setTranscriptFilter] = useState('');

  const [selectedOption, setSelectedOption] = useState(null);
  const [checked, setChecked] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const isCompleted = state.completedSegmentIds.includes(segment.id);
  const prevSegment = segmentIndex > 0 ? module.segments[segmentIndex - 1] : null;
  const nextSegment =
    segmentIndex < module.segments.length - 1 ? module.segments[segmentIndex + 1] : null;

  useEffect(() => {
    saveResumePosition(course.id, segment.id, 0);
    setState(getStudentState());
    setIsPlaying(false);
    setAudioProgress(0);
    setTranscriptFilter('');
    setSelectedOption(null);
    setChecked(false);
    setSavedNotice(false);
  }, [course.id, segment.id]);

  const readParagraphs = useMemo(() => {
    if (Array.isArray(segment.read)) return segment.read;
    if (Array.isArray(segment.read?.paragraphs)) return segment.read.paragraphs;
    if (Array.isArray(segment.paragraphs)) return segment.paragraphs;
    if (typeof segment.read === 'string') return [segment.read];
    return [
      `This micro-lesson covers the core ideas of ${segment.title} in ${module.title}.`,
      'Take your time reviewing the concepts below or switch formats whenever helpful.'
    ];
  }, [segment, module.title]);

  const transcriptLines = useMemo(() => {
    if (Array.isArray(segment.listen?.lines)) {
      return segment.listen.lines.map((item) =>
        typeof item === 'string' ? item : item.text
      );
    }
    if (Array.isArray(segment.transcript)) {
      return segment.transcript.map((item) =>
        typeof item === 'string' ? item : item.text
      );
    }
    return readParagraphs;
  }, [segment, readParagraphs]);

  useEffect(() => {
    if (!isPlaying || activeFormat !== 'Listen') return undefined;

    const timer = window.setInterval(() => {
      setAudioProgress((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          return 100;
        }
        return Math.min(100, prev + 2 * playbackSpeed);
      });
    }, 400);

    return () => window.clearInterval(timer);
  }, [isPlaying, activeFormat, playbackSpeed]);

  const activeLineIndex = Math.min(
    transcriptLines.length - 1,
    Math.floor((audioProgress / 100) * transcriptLines.length)
  );

  const filteredTranscript = transcriptLines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) =>
      line.toLowerCase().includes(transcriptFilter.toLowerCase())
    );

  const visualNodes = useMemo(() => {
    if (Array.isArray(segment.visual?.nodes)) return segment.visual.nodes;
    if (Array.isArray(segment.visualNodes)) return segment.visualNodes;
    if (Array.isArray(segment.keyPoints)) {
      return segment.keyPoints.map((point, i) => ({
        step: `Concept ${i + 1}`,
        detail: point
      }));
    }
    return [
      { step: '1. Core Idea', detail: segment.title },
      { step: '2. Key Takeaway', detail: readParagraphs[0] }
    ];
  }, [segment, readParagraphs]);

  const visualAltText =
    segment.visual?.altText ||
    segment.visualAltText ||
    `Concept map summarizing ${segment.title} across ${visualNodes.length} structured steps.`;

  const checkin = segment.checkin || segment.checkIn || null;
  const correctIndex =
    typeof checkin?.answerIndex === 'number'
      ? checkin.answerIndex
      : typeof checkin?.correctIndex === 'number'
      ? checkin.correctIndex
      : 0;
  const isAnswerRight = selectedOption === correctIndex;

  const handleFormatChange = (fmt) => {
    const updated = updateDisplayPrefs({ preferredFormat: fmt });
    setPrefs(updated);
    if (fmt !== 'Listen') {
      setIsPlaying(false);
    }
  };

  const handleMarkComplete = () => {
    const nextState = completeSegment(segment.id);
    setState(nextState);
    setSavedNotice(true);
  };

  const moduleProgressPercent = Math.round(
    ((segmentIndex + 1) / module.segments.length) * 100
  );

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <header className="student-player-header">
          <div className="student-player-header__top">
            <Link
              to={`/courses/${course.id}/modules/${module.id}`}
              className="student-back-link"
            >
              ◂ Back to {module.title}
            </Link>

            <span className="student-duration-pill">
              Segment {segment.number} of {module.segments.length} · ~{segment.durationMin} min
            </span>
          </div>

          <div
            className="student-thin-bar"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={module.segments.length}
            aria-valuenow={segment.number}
            aria-label={`Segment ${segment.number} of ${module.segments.length}`}
          >
            <div
              className="student-thin-bar__fill"
              style={{ width: `${moduleProgressPercent}%` }}
            />
          </div>

          <div className="student-format-bar">
            <span className="student-format-bar__label">Format:</span>
            <div className="student-format-chips" role="group" aria-label="Lesson format">
              {['Read', 'Listen', 'Visual'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className={`student-chip-btn ${
                    activeFormat === fmt ? 'student-chip-btn--active' : ''
                  }`}
                  aria-pressed={activeFormat === fmt}
                  onClick={() => handleFormatChange(fmt)}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </header>

        <section className="student-player-surface" aria-label="Lesson content">
          <div style={{ marginBottom: '1.1rem' }}>
            <span className="student-eyebrow">Lesson · {activeFormat}</span>
            <h2 className="student-continue-card__title" style={{ marginBottom: 0 }}>
              {segment.title}
            </h2>
          </div>

          {activeFormat === 'Read' && (
            <div className="student-read-body">
              {readParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          )}

          {activeFormat === 'Listen' && (
            <div className="student-listen-layout">
              <div className="student-audio-card">
                <div className="student-audio-controls">
                  <button
                    type="button"
                    className="student-primary-btn student-primary-btn--sm"
                    onClick={() => setIsPlaying((prev) => !prev)}
                  >
                    {isPlaying ? '❚❚ Pause' : '▶ Play audio'}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={audioProgress}
                    aria-label="Audio playback progress"
                    className="student-audio-scrubber"
                    onChange={(e) => setAudioProgress(Number(e.target.value))}
                  />

                  <div className="student-speed-group" role="group" aria-label="Playback speed">
                    {PLAYBACK_SPEEDS.map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        className={`student-chip-btn student-chip-btn--xs ${
                          playbackSpeed === spd ? 'student-chip-btn--active' : ''
                        }`}
                        aria-pressed={playbackSpeed === spd}
                        onClick={() => setPlaybackSpeed(spd)}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="student-captions-box" aria-live="polite">
                  <span className="student-captions-box__tag">Live Captions</span>
                  <p className="student-captions-box__text">
                    {transcriptLines[activeLineIndex] || ''}
                  </p>
                </div>
              </div>

              <div className="student-transcript-panel">
                <div className="student-transcript-panel__header">
                  <strong>Transcript</strong>
                  <input
                    type="search"
                    className="student-search-input student-search-input--sm"
                    placeholder="Search transcript..."
                    aria-label="Search transcript"
                    value={transcriptFilter}
                    onChange={(e) => setTranscriptFilter(e.target.value)}
                  />
                </div>

                <div className="student-transcript-panel__lines">
                  {filteredTranscript.map(({ line, index }) => (
                    <p
                      key={index}
                      className={
                        index === activeLineIndex ? 'student-transcript-line--active' : ''
                      }
                      onClick={() =>
                        setAudioProgress(
                          Math.round((index / Math.max(1, transcriptLines.length)) * 100)
                        )
                      }
                      style={{ cursor: 'pointer' }}
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeFormat === 'Visual' && (
            <div className="student-visual-body">
              <div className="student-visual-nodes">
                {visualNodes.map((node, idx) => (
                  <div key={idx} className="student-visual-node">
                    <div className="student-visual-node__step">{node.step}</div>
                    <div className="student-visual-node__detail">{node.detail}</div>
                  </div>
                ))}
              </div>

              <p className="student-alt-text-box">
                <strong>Accessible summary:</strong> {visualAltText}
              </p>
            </div>
          )}
        </section>

        {checkin && (
          <fieldset className="student-checkin-card">
            <legend className="student-checkin-card__legend">Check-in</legend>
            <p className="student-checkin-card__question">Q: {checkin.question}</p>

            <div className="student-checkin-options">
              {checkin.options.map((option, idx) => {
                const selected = selectedOption === idx;
                return (
                  <label
                    key={idx}
                    className={`student-radio-option ${
                      selected ? 'student-radio-option--selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name={`checkin-${segment.id}`}
                      checked={selected}
                      onChange={() => {
                        setSelectedOption(idx);
                        setChecked(false);
                      }}
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>

            <div>
              <button
                type="button"
                className="student-ghost-btn student-ghost-btn--sm"
                disabled={selectedOption === null}
                onClick={() => setChecked(true)}
              >
                Check answer
              </button>
            </div>

            {checked && (
              <div
                role="status"
                className={`student-feedback-banner ${
                  isAnswerRight
                    ? 'student-feedback-banner--right'
                    : 'student-feedback-banner--wrong'
                }`}
              >
                {isAnswerRight
                  ? checkin.explanation || 'Nice work — that is correct.'
                  : checkin.hint ||
                    'Not quite. Review the lesson above and try another choice.'}
              </div>
            )}
          </fieldset>
        )}

        {savedNotice && (
          <div className="student-saved-banner" role="status">
            <span>✓ Progress saved (+10 effort points)</span>
            <Link to={`/courses/${course.id}`} className="student-text-link">
              Back to Course Modules ▸
            </Link>
          </div>
        )}

        <footer className="student-player-footer">
          <button
            type="button"
            className="student-ghost-btn"
            disabled={!prevSegment}
            onClick={() => prevSegment && navigate(`/lessons/${prevSegment.id}`)}
          >
            ◂ Previous segment
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button
              type="button"
              className={isCompleted ? 'student-ghost-btn' : 'student-primary-btn'}
              onClick={handleMarkComplete}
            >
              {isCompleted ? '✓ Completed' : 'Mark segment complete'}
            </button>

            {nextSegment ? (
              <button
                type="button"
                className="student-primary-btn"
                onClick={() => navigate(`/lessons/${nextSegment.id}`)}
              >
                Next segment ▸
              </button>
            ) : (
              <button
                type="button"
                className="student-primary-btn"
                onClick={() => navigate(`/courses/${course.id}`)}
              >
                Finish module ▸
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}