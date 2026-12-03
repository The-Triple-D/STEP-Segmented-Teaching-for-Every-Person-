import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

function formatSeconds(sec) {
  const safe = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(safe / 60);
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function parseTimestamp(h, m, s, ms) {
  return (Number(h || 0) * 3600) + (Number(m) * 60) + Number(s) + (Number(ms) / 1000);
}

function buildSearchableCues(lesson, segment, lessonSegments) {
  const rawTranscript = String(lesson?.fullTranscript || '').trim();
  const lines = rawTranscript.replace(/\r\n/g, '\n').split('\n');
  const tsRegex = /(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{3})/;

  const timedCues = [];
  let start = null;
  let end = null;
  let buffer = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const match = line.match(tsRegex);
    if (match) {
      if (start !== null && buffer.length > 0) {
        timedCues.push({
          id: `cue-${timedCues.length + 1}`,
          startTime: start,
          endTime: end,
          segmentId: segment?.id || null,
          segmentNumber: segment?.number || 1,
          text: buffer.join(' ').trim(),
        });
      }
      start = parseTimestamp(match[1], match[2], match[3], match[4]);
      end = parseTimestamp(match[5], match[6], match[7], match[8]);
      buffer = [];
    } else if (!line) {
      if (start !== null && buffer.length > 0) {
        timedCues.push({
          id: `cue-${timedCues.length + 1}`,
          startTime: start,
          endTime: end,
          segmentId: segment?.id || null,
          segmentNumber: segment?.number || 1,
          text: buffer.join(' ').trim(),
        });
        start = null;
        end = null;
        buffer = [];
      }
    } else if (start !== null && !/^\d+$/.test(line) && line.toUpperCase() !== 'WEBVTT') {
      const clean = line.replace(/<[^>]+>/g, '').trim();
      if (clean) buffer.push(clean);
    }
  }
  if (start !== null && buffer.length > 0) {
    timedCues.push({
      id: `cue-${timedCues.length + 1}`,
      startTime: start,
      endTime: end,
      segmentId: segment?.id || null,
      segmentNumber: segment?.number || 1,
      text: buffer.join(' ').trim(),
    });
  }

  if (timedCues.length > 0) {
    return timedCues;
  }

  const cues = [];
  let cursor = 0;
  for (const seg of lessonSegments) {
    const segStart = seg.startTime != null ? Number(seg.startTime) : cursor;
    const segDur =
      seg.endTime != null && Number(seg.endTime) > segStart
        ? Number(seg.endTime) - segStart
        : (seg.durationMin || 2) * 60;

    const sentences = (String(seg.text || '').match(/[^.!?]+(?:[.!?]+|$)/g) || [seg.text])
      .map((s) => s.trim())
      .filter(Boolean);

    const totalWords = Math.max(1, String(seg.text || '').split(/\s+/).length);
    let localTime = segStart;

    sentences.forEach((sentence, idx) => {
      const words = Math.max(1, sentence.split(/\s+/).length);
      const slice = Math.max(3, segDur * (words / totalWords));
      cues.push({
        id: `${seg.id}-s-${idx + 1}`,
        startTime: Math.round(localTime),
        endTime: Math.round(localTime + slice),
        segmentId: seg.id,
        segmentNumber: seg.number,
        text: sentence,
      });
      localTime += slice;
    });

    cursor = Math.max(cursor + segDur, localTime);
  }

  return cues;
}

function renderHighlightedText(text, query) {
  const q = String(query || '').trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={`${part}-${idx}`} className="student-transcript-highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function SegmentPlayer({
  course,
  lesson,
  segment,
  segmentIndex,
  lessonSegments,
  studentState,
  setStudentState,
  user,
}) {
  const navigate = useNavigate();

  const isVideoLesson =
    String(lesson?.sourceType || '').toUpperCase() === 'VIDEO' ||
    Boolean(lesson?.videoUrl);

  const formats =
    segment.formats ||
    (isVideoLesson ? ['Watch', 'Read', 'Listen', 'Visual'] : ['Read', 'Listen', 'Visual']);

  const initialFormat = formats.includes(studentState.preferredFormat)
    ? studentState.preferredFormat
    : isVideoLesson
      ? 'Watch'
      : formats[0];

  const isAlreadyDone = studentState.completedSegmentIds.includes(segment.id);
  const hasCheckIn = Boolean(
    segment?.checkin?.question &&
    Array.isArray(segment?.checkin?.options) &&
    segment.checkin.options.length > 0
  );

  const [activeFormat, setActiveFormat] = useState(initialFormat);
  const [textMode, setTextMode] = useState('full');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(1);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [transcriptQuery, setTranscriptQuery] = useState('');
  const [audioSeconds, setAudioSeconds] = useState(() =>
    segment.startTime != null ? Math.floor(Number(segment.startTime)) : 0
  );
  const totalAudioSeconds = (segment?.durationMin || 2) * 60;

  const [segmentDone, setSegmentDone] = useState(isAlreadyDone);
  const [selectedOption, setSelectedOption] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [lessonCompleted, setLessonCompleted] = useState(false);
  const headingRef = useRef(null);
  const videoRef = useRef(null);
  const checkInRef = useRef(null);

  const effectiveIsPlaying = Boolean(isPlaying && !studentState.lowStim);

  const searchableCues = useMemo(
    () => buildSearchableCues(lesson, segment, lessonSegments),
    [lesson, segment, lessonSegments]
  );

  const filteredCues = useMemo(() => {
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return searchableCues;
    return searchableCues.filter((cue) => cue.text.toLowerCase().includes(q));
  }, [searchableCues, transcriptQuery]);

  const activeCaptionCue = useMemo(() => {
    if (searchableCues.length === 0) return null;
    const match = searchableCues.find(
      (c) => audioSeconds >= c.startTime && audioSeconds <= (c.endTime || c.startTime + 8)
    );
    return match || searchableCues[0];
  }, [searchableCues, audioSeconds]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const revealCheckIn = useCallback(() => {
    setSegmentDone(true);
    setLiveAnnouncement('Segment completed. Check-in question is now available.');
    window.requestAnimationFrame(() => {
      checkInRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, []);

  useEffect(() => {
    if (videoRef.current && segment.startTime != null) {
      videoRef.current.currentTime = Number(segment.startTime);
    }

    updateStudentState((prev) => {
      if (
        prev.resume?.courseId === course.id &&
        prev.resume?.segmentId === segment.id
      ) {
        return prev;
      }
      return {
        ...prev,
        resume: {
          ...prev.resume,
          courseId: course.id,
          segmentId: segment.id,
        },
      };
    });

    if (headingRef.current) {
      headingRef.current.focus();
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [course.id, segment.id, segment.startTime]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.textTracks) return;
    for (let i = 0; i < videoEl.textTracks.length; i += 1) {
      videoEl.textTracks[i].mode = captionsEnabled ? 'showing' : 'hidden';
    }
  }, [captionsEnabled, activeFormat]);

  useEffect(() => {
    if (studentState.lowStim && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [studentState.lowStim]);

  useEffect(() => {
    if (!effectiveIsPlaying || (activeFormat === 'Watch' && lesson?.videoUrl)) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setAudioSeconds((prev) => {
        if (prev + 1 >= totalAudioSeconds) {
          setIsPlaying(false);
          revealCheckIn();
          return totalAudioSeconds;
        }
        return prev + 1;
      });
    }, Math.round(1000 / speed));
    return () => window.clearInterval(timer);
  }, [effectiveIsPlaying, speed, totalAudioSeconds, activeFormat, lesson?.videoUrl, revealCheckIn]);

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
    utterance.onend = () => {
      setIsSpeaking(false);
      revealCheckIn();
    };
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    setLiveAnnouncement(
      `Reading ${textMode === 'concise' ? 'concise' : 'full'} text at ${ttsSpeed}x speed.`
    );
    window.speechSynthesis.speak(utterance);
  };

  const handleTtsSpeedChange = (nextRate) => {
    setTtsSpeed(nextRate);
    if (isSpeaking && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeReadingText);
      utterance.rate = nextRate;
      utterance.onend = () => {
        setIsSpeaking(false);
        revealCheckIn();
      };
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

  const handleJumpToCue = (cue) => {
    if (cue.segmentId && cue.segmentId !== segment.id) {
      navigate(`/lessons/${cue.segmentId}`);
      return;
    }
    const targetSec = Number(cue.startTime) || 0;
    setAudioSeconds(targetSec);
    if (videoRef.current) {
      videoRef.current.currentTime = targetSec;
      if (!studentState.lowStim) {
        videoRef.current.play().catch((err) => {
          void err;
        });
      }
    } else if (!studentState.lowStim) {
      setIsPlaying(true);
    }
    setLiveAnnouncement(`Jumped to ${formatSeconds(targetSec)}.`);
  };

  const handlePauseAndReturn = () => {
    stopSpeech();
    setIsPlaying(false);
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    const updated = updateStudentState((prev) => ({
      ...prev,
      resume: {
        courseId: course.id,
        segmentId: segment.id,
        audioSeconds,
      },
    }));
    setStudentState(updated);
    navigate(`/courses/${course.id}/modules/${lesson.id}`);
  };

  const handleNext = () => {
    stopSpeech();

    if (!segmentDone && hasCheckIn) {
      setIsPlaying(false);
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      revealCheckIn();
      return;
    }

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
  const isCorrect = selectedOption === segment.checkin?.correctIndex;

  const primaryButtonLabel =
    !segmentDone && hasCheckIn
      ? 'Done with Segment'
      : segmentIndex + 1 < lessonSegments.length
        ? 'Next ▸'
        : 'Complete Lesson ✓';

  const renderSearchableTranscriptPanel = () => (
    <div className="student-transcript-panel" aria-label="Searchable video transcript">
      <div className="student-transcript-panel__header">
        <div>
          <span className="student-captions-box__tag">Searchable Transcript</span>
          <p className="student-transcript-panel__hint">
            Search any keyword or click a timestamp line to jump directly to that part of the lecture.
          </p>
        </div>

        <div className="student-transcript-search-wrap">
          <label htmlFor="transcript-search-input" className="student-sr-only">
            Search transcript
          </label>
          <input
            id="transcript-search-input"
            type="search"
            className="student-search-input student-search-input--sm"
            placeholder="Search transcript keywords..."
            value={transcriptQuery}
            onChange={(e) => setTranscriptQuery(e.target.value)}
          />
          {transcriptQuery.trim() && (
            <button
              type="button"
              className="student-chip-btn student-chip-btn--xs"
              onClick={() => setTranscriptQuery('')}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {transcriptQuery.trim() && (
        <div className="student-transcript-match-count" role="status">
          {filteredCues.length} matching {filteredCues.length === 1 ? 'line' : 'lines'} for &ldquo;{transcriptQuery.trim()}&rdquo;
        </div>
      )}

      {filteredCues.length === 0 ? (
        <div className="student-empty-box">
          No transcript lines matched &ldquo;{transcriptQuery}&rdquo;.
        </div>
      ) : (
        <div className="student-transcript-cue-list" role="list">
          {filteredCues.map((cue) => {
            const isCurrentCue = activeCaptionCue?.id === cue.id;
            return (
              <button
                key={cue.id}
                type="button"
                role="listitem"
                className={`student-transcript-cue ${
                  isCurrentCue ? 'student-transcript-cue--active' : ''
                }`}
                onClick={() => handleJumpToCue(cue)}
              >
                <span className="student-transcript-cue__time">
                  {formatSeconds(cue.startTime)}
                </span>
                <span className="student-transcript-cue__text">
                  {renderHighlightedText(cue.text, transcriptQuery)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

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
            {formats.map((fmt) => {
              const isActive = activeFormat === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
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
          {activeFormat === 'Watch' && (
            <div className="student-video-panel">
              {lesson.videoUrl ? (
                <div className="student-video-frame">
                  <video
                    ref={videoRef}
                    className="student-video-element"
                    src={lesson.videoUrl}
                    controls
                    preload="metadata"
                    crossOrigin="anonymous"
                    onLoadedMetadata={(e) => {
                      if (segment.startTime != null) {
                        e.currentTarget.currentTime = Number(segment.startTime);
                      }
                      const tracks = e.currentTarget.textTracks;
                      for (let i = 0; i < tracks.length; i += 1) {
                        tracks[i].mode = captionsEnabled ? 'showing' : 'hidden';
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const t = e.currentTarget.currentTime;
                      setAudioSeconds(t);
                      if (segment.endTime != null && t >= Number(segment.endTime) && !segmentDone) {
                        revealCheckIn();
                      }
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => {
                      setIsPlaying(false);
                      revealCheckIn();
                    }}
                  >
                    <track
                      kind="captions"
                      src={lesson.captionsVttUrl}
                      srcLang="en"
                      label="English Captions"
                      default
                    />
                  </video>
                </div>
              ) : (
                <div className="student-video-stage" role="region" aria-label="Lecture video caption player">
                  <div className="student-video-stage__meta">
                    <span className="student-captions-box__tag">Lecture Video Player</span>
                    <span className="student-audio-time">
                      {formatSeconds(audioSeconds)} / {formatSeconds(totalAudioSeconds)}
                    </span>
                  </div>

                  {captionsEnabled && (
                    <div className="student-video-caption-overlay" aria-live="polite">
                      {activeCaptionCue?.text || segment.text}
                    </div>
                  )}

                  <div className="student-audio-controls">
                    <button
                      type="button"
                      className="student-primary-btn student-primary-btn--sm"
                      onClick={() => setIsPlaying((p) => !p)}
                    >
                      {effectiveIsPlaying ? '⏸ Pause' : '▶ Play'}
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={totalAudioSeconds}
                      value={audioSeconds}
                      aria-label="Video timeline position"
                      className="student-audio-seek"
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setAudioSeconds(val);
                        if (val >= totalAudioSeconds) revealCheckIn();
                      }}
                    />

                    <label className="student-speed-control" htmlFor="video-speed-select">
                      <span>Speed</span>
                      <select
                        id="video-speed-select"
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
                  </div>
                </div>
              )}

              <div className="student-video-toolbar">
                <button
                  type="button"
                  className={`student-chip-btn ${captionsEnabled ? 'student-chip-btn--active' : ''}`}
                  aria-pressed={captionsEnabled}
                  onClick={() => setCaptionsEnabled((prev) => !prev)}
                >
                  {captionsEnabled ? 'CC: Captions On (Default)' : 'CC: Captions Off'}
                </button>
              </div>

              {renderSearchableTranscriptPanel()}
            </div>
          )}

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
                  aria-label={effectiveIsPlaying ? 'Pause audio' : 'Play audio'}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {effectiveIsPlaying ? '⏸ Pause' : '▶ Play'}
                </button>

                <input
                  type="range"
                  min={0}
                  max={totalAudioSeconds}
                  value={audioSeconds}
                  aria-label="Audio seek position"
                  className="student-audio-seek"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAudioSeconds(val);
                    if (val >= totalAudioSeconds) revealCheckIn();
                  }}
                />

                <span className="student-audio-time">
                  {formatSeconds(audioSeconds)} / {formatSeconds(totalAudioSeconds)}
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
                  className={`student-chip-btn ${captionsEnabled ? 'student-chip-btn--active' : ''}`}
                  aria-pressed={captionsEnabled}
                  onClick={() => setCaptionsEnabled((t) => !t)}
                >
                  {captionsEnabled ? 'Captions On' : 'Show Captions'}
                </button>
              </div>

              {captionsEnabled && (
                <div className="student-captions-box">
                  <span className="student-captions-box__tag">Live Captions</span>
                  <p className="student-lesson-text">{activeCaptionCue?.text || segment.text}</p>
                </div>
              )}

              {renderSearchableTranscriptPanel()}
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

        {segmentDone && hasCheckIn && (
          <section
            ref={checkInRef}
            className="student-checkin-card"
            aria-labelledby="checkin-heading"
          >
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
                    Not quite. Try another option above or review the lesson text, then continue when ready.
                  </span>
                )}
              </div>
            )}
          </section>
        )}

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
            {primaryButtonLabel}
          </button>
        </footer>

        <div className="student-sr-only" aria-live="polite">
          {liveAnnouncement}
        </div>
      </main>
    </div>
  );
}

export default function LessonPage() {
  const { segmentId } = useParams();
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
      .catch((err) => {
        void err;
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const { course, lesson, segment, segmentIndex } = useMemo(
    () => findCourseAndSegment(segmentId, courses),
    [segmentId, courses]
  );

  const lessonSegments = useMemo(() => lesson?.segments || [], [lesson]);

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

  return (
    <SegmentPlayer
      key={segment.id}
      course={course}
      lesson={lesson}
      segment={segment}
      segmentIndex={segmentIndex}
      lessonSegments={lessonSegments}
      studentState={studentState}
      setStudentState={setStudentState}
      user={user}
    />
  );
}