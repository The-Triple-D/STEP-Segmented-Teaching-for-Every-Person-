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

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
  'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now',
  'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she',
  'too', 'use', 'that', 'with', 'have', 'this', 'will', 'your', 'from', 'they', 'know',
  'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just',
  'like', 'long', 'make', 'many', 'more', 'only', 'over', 'such', 'take', 'than', 'them',
  'well', 'were', 'what', 'into', 'also', 'then', 'there', 'which', 'their', 'about',
  'would', 'could', 'should', 'these', 'those', 'being', 'between', 'through', 'during',
  'before', 'after', 'above', 'below', 'each', 'other', 'most', 'same', 'different',
  'part', 'component', 'components', 'thing', 'things', 'going', 'able', 'based',
  'used', 'using', 'done', 'made', 'work', 'works', 'working', 'even', 'still',
]);

function cleanDisplayText(raw) {
  return String(raw || '')
    .replace(/\s+#{1,6}\s+/g, ' ')
    .replace(/^#{1,6}\s+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoSentences(text) {
  const cleaned = cleanDisplayText(text);
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+(?:[.!?]+|$)/g);
  return (matches || []).map((s) => s.trim()).filter(Boolean);
}

function extractKeyTerms(text, maxTerms = 4) {
  const cleaned = cleanDisplayText(text);
  if (!cleaned) return [];

  const freq = new Map();
  const words = cleaned.match(/[A-Za-z][A-Za-z0-9.+#-]{2,}/g) || [];

  for (const rawWord of words) {
    const cleanWord = rawWord.replace(/^[.-]+|[.-]+$/g, '');
    const lower = cleanWord.toLowerCase();
    if (!lower || lower.length < 3 || STOP_WORDS.has(lower)) continue;
    const existing = freq.get(lower);
    if (existing) {
      existing.count += 1;
    } else {
      freq.set(lower, { label: cleanWord, count: 1 });
    }
  }

  return Array.from(freq.values())
    .sort((a, b) => b.count - a.count || b.label.length - a.label.length)
    .slice(0, maxTerms)
    .map((item) => item.label.replace(/\b\w/g, (ch) => ch.toUpperCase()));
}

function buildTopicHeading(rawTitle, fullText, segmentNumber = 1) {
  const keyTerms = extractKeyTerms(fullText, 3);
  if (keyTerms.length >= 2) {
    return `${keyTerms[0]} & ${keyTerms[1]}`;
  }
  if (keyTerms.length === 1) {
    return `${keyTerms[0]} Overview`;
  }
  const cleaned = cleanDisplayText(rawTitle).replace(/\.{2,}$/, '').trim();
  return cleaned || `Segment ${segmentNumber}`;
}

function buildSmartSummary(conciseText, fullText) {
  const cleanFull = cleanDisplayText(fullText);
  const sentences = splitIntoSentences(cleanFull);
  if (sentences.length <= 2) {
    return cleanDisplayText(conciseText) || cleanFull;
  }

  const termFreq = new Map();
  const allWords = cleanFull.toLowerCase().match(/[a-z]{3,}/g) || [];
  for (const w of allWords) {
    if (!STOP_WORDS.has(w)) {
      termFreq.set(w, (termFreq.get(w) || 0) + 1);
    }
  }

  const scored = sentences.map((sentence, idx) => {
    const words = sentence.toLowerCase().match(/[a-z]{3,}/g) || [];
    const uniqueMeaningful = new Set(words.filter((w) => !STOP_WORDS.has(w)));
    let score = 0;
    uniqueMeaningful.forEach((w) => {
      score += termFreq.get(w) || 0;
    });

    const wordLen = words.length;
    if (wordLen < 6) score *= 0.65;
    if (wordLen > 42) score *= 0.85;
    if (/^(and then|now,|so,|again,|okay,|alright,)\b/i.test(sentence.trim())) {
      score *= 0.8;
    }

    return { sentence, idx, score };
  });

  const targetCount = sentences.length >= 6 ? 3 : 2;
  const sortedByScore = [...scored].sort((a, b) => b.score - a.score);
  const selected = [];

  for (const candidate of sortedByScore) {
    if (selected.length >= targetCount) break;
    const isTooClose = selected.some((s) => Math.abs(s.idx - candidate.idx) === 1);
    if (!isTooClose || selected.length + (sortedByScore.length - selected.length) <= targetCount) {
      selected.push(candidate);
    }
  }

  while (selected.length < targetCount && selected.length < scored.length) {
    const next = sortedByScore.find((item) => !selected.some((s) => s.idx === item.idx));
    if (!next) break;
    selected.push(next);
  }

  const digest = selected
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.sentence.trim())
    .join(' ')
    .trim();

  if (digest && digest.length < cleanFull.length) {
    return digest;
  }

  return cleanDisplayText(conciseText) || cleanFull;
}

function trimToSentenceBoundary(sentence, maxWords = 24) {
  const cleaned = cleanDisplayText(sentence);
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/);
  if (words.length <= maxWords) {
    return /[.!?]["')\]]*$/.test(cleaned) ? cleaned : `${cleaned}.`;
  }

  const slice = words.slice(0, maxWords).join(' ');
  const clauseMatch = slice.match(/^(.*?)[,;:]\s+[^,;:]*$/);
  const base = clauseMatch && clauseMatch[1].split(/\s+/).length >= 8
    ? clauseMatch[1].trim()
    : slice.trim();

  return `${base.replace(/[.!?]+$/, '')}.`;
}

function buildVisualPoints(fullText, summaryText) {
  const source = cleanDisplayText(summaryText || fullText);
  const sentences = splitIntoSentences(source);
  return sentences.slice(0, 3).map((s) => trimToSentenceBoundary(s, 22));
}

function buildEnhancedCheckIn(segment, fullText, keyTerms) {
  const existing = segment?.checkin || {};
  const rawQuestion = cleanDisplayText(existing.question);
  const isGenericPrompt =
    !rawQuestion || /^which statement best summarizes segment\s+\d+\??$/i.test(rawQuestion);

  const sentences = splitIntoSentences(fullText);
  const focusTerm = keyTerms[0] || 'this topic';
  const matchingSentence =
    sentences.find((s) => new RegExp(`\\b${focusTerm}\\b`, 'i').test(s)) ||
    sentences[0] ||
    cleanDisplayText(fullText);

  const cleanCorrect = trimToSentenceBoundary(matchingSentence, 26);

  const rawOptions = Array.isArray(existing.options) ? existing.options : [];
  const hasTruncatedOption = rawOptions.some((opt) =>
    /\.\.\.$/.test(cleanDisplayText(opt))
  );

  if (!isGenericPrompt && !hasTruncatedOption && rawOptions.length >= 2) {
    return {
      question: rawQuestion,
      options: rawOptions.map((o) => cleanDisplayText(o)),
      correctIndex: typeof existing.correctIndex === 'number' ? existing.correctIndex : 0,
      explanation:
        cleanDisplayText(existing.explanation) ||
        `This matches how ${focusTerm} is explained in this segment.`,
    };
  }

  const distractor = 'It focuses on unrelated topics not discussed in this segment.';

  return {
    question: `Which statement accurately reflects what is covered about ${focusTerm} in this segment?`,
    options: [cleanCorrect, distractor],
    correctIndex: 0,
    explanation:
      cleanDisplayText(existing.explanation) ||
      `This statement directly reflects the discussion around ${focusTerm} in this segment.`,
  };
}

function buildWordTokens(text) {
  const source = String(text || '');
  const tokens = [];
  const regex = /(\S+)/g;
  let match;
  let wordIndex = 0;

  while ((match = regex.exec(source)) !== null) {
    tokens.push({
      type: 'word',
      wordIndex,
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
    wordIndex += 1;
  }

  return tokens;
}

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
  const [activeWordIndex, setActiveWordIndex] = useState(-1);
  const totalAudioSeconds = (segment?.durationMin || 2) * 60;

  const [selectedOption, setSelectedOption] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [lessonCompleted, setLessonCompleted] = useState(false);
  const headingRef = useRef(null);
  const listenSessionRef = useRef(0);

  const fullListenText = useMemo(
    () => cleanDisplayText(segment?.text || ''),
    [segment?.text]
  );

  const conciseSummaryText = useMemo(
    () => buildSmartSummary(segment?.conciseText, fullListenText),
    [segment?.conciseText, fullListenText]
  );

  const visualKeyTerms = useMemo(
    () => extractKeyTerms(fullListenText, 4),
    [fullListenText]
  );

  const topicHeading = useMemo(
    () => buildTopicHeading(segment?.title, fullListenText, segment?.number || segmentIndex + 1),
    [segment?.title, fullListenText, segment?.number, segmentIndex]
  );

  const visualPoints = useMemo(
    () => buildVisualPoints(fullListenText, conciseSummaryText),
    [fullListenText, conciseSummaryText]
  );

  const checkInData = useMemo(
    () => buildEnhancedCheckIn(segment, fullListenText, visualKeyTerms),
    [segment, fullListenText, visualKeyTerms]
  );

  const wordTokens = useMemo(() => buildWordTokens(fullListenText), [fullListenText]);

  const stopSpeech = () => {
    listenSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveWordIndex(-1);
  };

  const findWordIndexAtChar = (charPos) => {
    for (let i = 0; i < wordTokens.length; i += 1) {
      const tok = wordTokens[i];
      if (charPos >= tok.start && charPos <= tok.end + 1) {
        return tok.wordIndex;
      }
    }
    return -1;
  };

  const startListenSpeech = (rate = speed, startSec = audioSeconds) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !fullListenText) {
      setLiveAnnouncement('Audio speech is not supported in this browser.');
      return;
    }

    const sessionId = listenSessionRef.current + 1;
    listenSessionRef.current = sessionId;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);

    const progressRatio =
      totalAudioSeconds > 0 ? Math.min(Math.max(startSec / totalAudioSeconds, 0), 0.98) : 0;
    const rawOffset = Math.floor(fullListenText.length * progressRatio);
    let charOffset = 0;
    if (rawOffset > 0) {
      const spaceIdx = fullListenText.indexOf(' ', rawOffset);
      charOffset = spaceIdx !== -1 ? spaceIdx + 1 : rawOffset;
    }

    const spokenText =
      charOffset > 0 && charOffset < fullListenText.length
        ? fullListenText.slice(charOffset)
        : fullListenText;

    const initialWord = findWordIndexAtChar(charOffset);
    setActiveWordIndex(initialWord);

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = rate;
    utterance.onboundary = (event) => {
      if (listenSessionRef.current !== sessionId) return;
      if (event.name && event.name !== 'word') return;
      if (typeof event.charIndex === 'number') {
        const idx = findWordIndexAtChar(charOffset + event.charIndex);
        if (idx !== -1) {
          setActiveWordIndex(idx);
        }
      }
    };
    utterance.onend = () => {
      if (listenSessionRef.current !== sessionId) return;
      setIsPlaying(false);
      setAudioSeconds(totalAudioSeconds);
      setActiveWordIndex(-1);
    };
    utterance.onerror = () => {
      if (listenSessionRef.current !== sessionId) return;
      setIsPlaying(false);
      setActiveWordIndex(-1);
    };

    window.speechSynthesis.speak(utterance);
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
    setActiveWordIndex(-1);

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
      stopSpeech();
    }
  }, [studentState.lowStim, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setAudioSeconds((prev) => {
        if (prev + 1 >= totalAudioSeconds) {
          setIsPlaying(false);
          setActiveWordIndex(-1);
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
    textMode === 'concise' ? conciseSummaryText : fullListenText;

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

    setIsPlaying(false);
    setActiveWordIndex(-1);
    listenSessionRef.current += 1;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeReadingText);
    utterance.rate = ttsSpeed;
    utterance.onend = () => setIsSpeaking(false);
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
      listenSessionRef.current += 1;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activeReadingText);
      utterance.rate = nextRate;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleToggleListenPlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      setLiveAnnouncement('Audio paused.');
      return;
    }

    const nextStart = audioSeconds >= totalAudioSeconds ? 0 : audioSeconds;
    if (audioSeconds >= totalAudioSeconds) {
      setAudioSeconds(0);
    }
    setIsPlaying(true);
    startListenSpeech(speed, nextStart);
    setLiveAnnouncement(`Playing audio at ${speed}x speed.`);
  };

  const handleListenSpeedChange = (nextSpeed) => {
    setSpeed(nextSpeed);
    if (isPlaying) {
      startListenSpeech(nextSpeed, audioSeconds);
    }
  };

  const handleListenSeekChange = (nextSec) => {
    setAudioSeconds(nextSec);
    if (isPlaying) {
      startListenSpeech(speed, nextSec);
    }
  };

  const handleFormatSwitch = (fmt) => {
    setIsPlaying(false);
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
    setIsPlaying(false);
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
  const isCorrect = selectedOption === checkInData.correctIndex;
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
              {topicHeading}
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

                {conciseSummaryText && conciseSummaryText !== fullListenText && (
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
                  onClick={handleToggleListenPlay}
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
                  onChange={(e) => handleListenSeekChange(Number(e.target.value))}
                />

                <span className="student-audio-time">
                  {formatTime(audioSeconds)} / {formatTime(totalAudioSeconds)}
                </span>

                <label className="student-speed-control" htmlFor="audio-speed-select">
                  <span>Speed</span>
                  <select
                    id="audio-speed-select"
                    value={speed}
                    onChange={(e) => handleListenSpeedChange(Number(e.target.value))}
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
                  <p className="student-lesson-text">
                    {wordTokens.map((tok) => {
                      const isCurrent = isPlaying && tok.wordIndex === activeWordIndex;
                      const isSpoken =
                        isPlaying && activeWordIndex >= 0 && tok.wordIndex < activeWordIndex;
                      return (
                        <React.Fragment key={tok.wordIndex}>
                          <span
                            style={
                              isCurrent
                                ? {
                                    backgroundColor: 'rgba(129, 140, 248, 0.35)',
                                    color: '#ffffff',
                                    borderRadius: '4px',
                                    padding: '1px 3px',
                                    fontWeight: 600,
                                  }
                                : isSpoken
                                  ? { opacity: 0.92 }
                                  : undefined
                            }
                          >
                            {tok.text}
                          </span>{' '}
                        </React.Fragment>
                      );
                    })}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeFormat === 'Visual' && (
            <div className="student-visual-panel">
              {visualKeyTerms.length > 0 && (
                <div className="student-visual-diagram" role="list" aria-label="Key topics in segment">
                  {visualKeyTerms.map((term, idx) => (
                    <React.Fragment key={term}>
                      <div
                        role="listitem"
                        className={`student-diagram-node ${
                          idx === 0 ? 'student-diagram-node--accent' : ''
                        }`}
                      >
                        {term}
                      </div>
                      {idx < visualKeyTerms.length - 1 && (
                        <span className="student-diagram-arrow" aria-hidden="true">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="student-alt-text-box">
                <strong>Segment Key Takeaways:</strong>
                <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem' }}>
                  {visualPoints.map((pt, idx) => (
                    <li key={idx} style={{ marginBottom: '0.35rem' }}>
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <section className="student-checkin-card" aria-labelledby="checkin-heading">
          <span id="checkin-heading" className="student-eyebrow">
            Check-in
          </span>

          <fieldset className="student-fieldset">
            <legend className="student-legend">Q: {checkInData.question}</legend>

            <div className="student-radio-list">
              {checkInData.options.map((opt, idx) => {
                const checked = selectedOption === idx;
                return (
                  <label
                    key={`${idx}-${opt}`}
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
                <span>✓ {checkInData.explanation}</span>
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