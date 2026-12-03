import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import {
  getInstructorCourses,
  syncInstructorCoursesFromBackend,
} from '../context/instructorStore.js';
import '../styles/instructor.css';

const LESSON_API = 'http://localhost:8080/lesson/api';
const SEGMENT_API = 'http://localhost:8080/segment/api';
const CHECKIN_API = 'http://localhost:8080/checkin/api';

const MIN_MEANINGFUL_WORDS = 8;

function cleanTranscriptInput(rawText) {
  const input = String(rawText || '').replace(/\r\n/g, '\n');
  if (!input.trim()) return '';

  const lines = input.split('\n');
  const cleanedLines = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();

    if (!line) {
      cleanedLines.push('');
      continue;
    }

    if (/^WEBVTT\b/i.test(line)) {
      continue;
    }

    if (/^\d+$/.test(line) && lines[i + 1] && /\d{2}:\d{2}:\d{2}[.,]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[.,]\d{3}/.test(lines[i + 1])) {
      continue;
    }

    if (/\d{1,2}:\d{2}:\d{2}[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[.,]\d{3}/.test(line)) {
      continue;
    }

    let normalized = line.replace(/^#{1,6}\s+/, '');
    normalized = normalized.replace(/^Notes:\s*/i, '');
    normalized = normalized.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*-\s*(?:\d{1,2}:\d{2}(?::\d{2})?)?\b/g, ' ');
    normalized = normalized.replace(/\s+/g, ' ').trim();

    if (normalized) {
      cleanedLines.push(normalized);
    }
  }

  return cleanedLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function estimateMinutes(wordCount) {
  if (!wordCount || wordCount <= 0) return 0;
  return Math.max(1, Math.ceil(wordCount / 150));
}

function splitSentencesClient(text) {
  const tokens = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
    .match(/[^.!?]+(?:[.!?]+|$)/g);
  return (tokens || []).map((s) => s.trim()).filter(Boolean);
}

function buildCleanRecap(text, fallbackIndex = 0) {
  const sentences = splitSentencesClient(text);
  const candidate = sentences.find((s) => countWords(s) >= 4) || sentences[0] || text;
  const cleaned = String(candidate || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || countWords(cleaned) < 2) {
    return `Segment ${fallbackIndex + 1} overview`;
  }
  if (cleaned.length <= 110) {
    return cleaned;
  }
  return `${cleaned.slice(0, 107).trim()}...`;
}

function fallbackChunkText(rawText, targetWords = 250, breakMode = 'sentence') {
  const cleanedInput = cleanTranscriptInput(rawText);
  if (!cleanedInput) return [];

  if (breakMode === 'paragraph') {
    return cleanedInput
      .split(/\n\s*\n+/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((text, idx) => {
        const wc = countWords(text);
        return {
          recap: buildCleanRecap(text, idx),
          text,
          wordCount: wc,
          estimatedMinutes: estimateMinutes(wc),
          startTime: null,
          endTime: null,
        };
      });
  }

  const sentences = splitSentencesClient(cleanedInput);
  if (sentences.length === 0) {
    const single = cleanedInput.replace(/\s+/g, ' ').trim();
    const wc = countWords(single);
    return wc
      ? [
          {
            recap: buildCleanRecap(single, 0),
            text: single,
            wordCount: wc,
            estimatedMinutes: estimateMinutes(wc),
            startTime: null,
            endTime: null,
          },
        ]
      : [];
  }

  const chunks = [];
  let current = [];
  let currentWords = 0;

  for (const s of sentences) {
    const w = countWords(s);
    if (currentWords > 0 && currentWords + w > targetWords) {
      const full = current.join(' ').trim();
      const wc = countWords(full);
      chunks.push({
        recap: buildCleanRecap(full, chunks.length),
        text: full,
        wordCount: wc,
        estimatedMinutes: estimateMinutes(wc),
        startTime: null,
        endTime: null,
      });
      current = [s];
      currentWords = w;
    } else {
      current.push(s);
      currentWords += w;
    }
  }

  if (current.length > 0) {
    const full = current.join(' ').trim();
    const wc = countWords(full);
    chunks.push({
      recap: buildCleanRecap(full, chunks.length),
      text: full,
      wordCount: wc,
      estimatedMinutes: estimateMinutes(wc),
      startTime: null,
      endTime: null,
    });
  }

  return chunks;
}

<<<<<<< HEAD
function validateUploadForm({ selectedCourseId, courseList, lessonTitle, segments, checkIns }) {
  if (!selectedCourseId || !courseList.some((c) => String(c.id) === String(selectedCourseId))) {
    return 'Please select a valid course from Assigned Courses.';
  }

  const cleanTitle = lessonTitle.trim();
  if (!cleanTitle) {
    return 'Lesson Title is required.';
  }
  if (cleanTitle.length < 3) {
    return 'Lesson Title must be at least 3 characters long.';
  }

  if (!Array.isArray(segments) || segments.length === 0) {
    return 'Please upload a file or paste lecture text to generate segments first.';
  }

  const emptySegIdx = segments.findIndex((s) => !String(s.text || '').trim());
  if (emptySegIdx !== -1) {
    return `Segment ${emptySegIdx + 1} cannot be empty. Enter text or merge it with an adjacent segment.`;
  }

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const ci = checkIns[seg.id];
    if (!ci) continue;

    const qText = (ci.questionText || '').trim();
    const optA = (ci.optionA || '').trim();
    const optB = (ci.optionB || '').trim();
    const optC = (ci.optionC || '').trim();
    const answer = (ci.correctAnswer || '').trim();

    const hasAnyCheckInField = Boolean(qText || optA || optB || optC || answer);
    if (!hasAnyCheckInField) continue;

    if (!qText) {
      return `Segment ${i + 1} check-in: Question prompt is required when options or answers are provided.`;
    }
    if (!optA || !optB) {
      return `Segment ${i + 1} check-in: Both Option A and Option B are required.`;
    }
    if (answer) {
      const validOptions = [optA, optB, optC].filter(Boolean).map((o) => o.toLowerCase());
      if (!validOptions.includes(answer.toLowerCase())) {
        return `Segment ${i + 1} check-in: Correct answer must match Option A, Option B, or Option C.`;
      }
    }
  }

=======
function snapSegmentsToSentenceBoundaries(rawSegments, targetWords = 250) {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return [];

  const isCompleteSentenceEnd = (txt) => /[.!?]["')\]]*\s*$/.test(String(txt || '').trim());

  const snapped = [];
  let carryOver = '';

  for (let i = 0; i < rawSegments.length; i += 1) {
    const seg = rawSegments[i];
    let text = cleanTranscriptInput(`${carryOver} ${seg.text || ''}`);
    carryOver = '';

    if (!text) continue;

    if (i < rawSegments.length - 1 && !isCompleteSentenceEnd(text)) {
      const sentences = splitSentencesClient(text);
      if (sentences.length > 1) {
        const lastSent = sentences[sentences.length - 1];
        if (!isCompleteSentenceEnd(lastSent)) {
          carryOver = lastSent;
          text = sentences.slice(0, -1).join(' ').trim();
        }
      }
    }

    if (text) {
      const wc = countWords(text);
      snapped.push({
        ...seg,
        text,
        wordCount: wc,
        estimatedMinutes: estimateMinutes(wc),
      });
    }
  }

  const needsRebalance = snapped.some((s) => s.wordCount > targetWords * 1.45);
  if (needsRebalance) {
    const combined = snapped.map((s) => s.text).join(' ');
    return fallbackChunkText(combined, targetWords, 'sentence');
  }

  return snapped;
}

function getInputQualityWarning(rawText, segmentsList) {
  const cleaned = cleanTranscriptInput(rawText);
  const totalW = countWords(cleaned);
  if (!cleaned || totalW === 0) return '';
  if (totalW < MIN_MEANINGFUL_WORDS) {
    return `Input is very short (${totalW} words). Add a full lecture transcript or notes so segments have meaningful study content.`;
  }
  if (segmentsList.length > 0 && !/[.!?]/.test(cleaned)) {
    return 'No sentence-ending punctuation (. ! ?) detected; chunks were grouped by length rather than sentence boundaries.';
  }
>>>>>>> pr-34-chunking
  return '';
}

export default function InstructorUpload() {
  const { user } = useAuth() || {};
  const { courseId: routeCourseId } = useParams();
  const fileInputRef = useRef(null);

  const cachedCourses = getInstructorCourses();
  const initialCourseId =
    routeCourseId && routeCourseId !== 'default'
      ? routeCourseId
      : cachedCourses[0]?.id || '';

  const [courseList, setCourseList] = useState(cachedCourses);
  const [loadingCourses, setLoadingCourses] = useState(cachedCourses.length === 0);
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);

  const [lessonTitle, setLessonTitle] = useState('');
  const [sourceType, setSourceType] = useState('PDF');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [lectureText, setLectureText] = useState('');

  const [targetWords, setTargetWords] = useState(250);
  const [breakMode, setBreakMode] = useState('sentence');
  const [autoDraftCheckIns, setAutoDraftCheckIns] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [segments, setSegments] = useState([]);
  const [extracting, setExtracting] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [splittingIndex, setSplittingIndex] = useState(null);
  const [checkIns, setCheckIns] = useState({});
  const [checkInFeedback, setCheckInFeedback] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [published, setPublished] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    syncInstructorCoursesFromBackend(user?.id, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setCourseList(list);
        if (list.length > 0) {
          setSelectedCourseId((prev) => {
            if (prev && list.some((c) => String(c.id) === String(prev))) {
              return prev;
            }
            if (
              routeCourseId
              && routeCourseId !== 'default'
              && list.some((c) => String(c.id) === String(routeCourseId))
            ) {
              return String(routeCourseId);
            }
            return String(list[0].id);
          });
        } else {
          setSelectedCourseId('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Could not load assigned courses from the server.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCourses(false);
      });

    return () => controller.abort();
  }, [user?.id, routeCourseId]);

  function seedDraftCheckIns(nextSegments, shouldSeed) {
    if (!shouldSeed) return;
    setCheckIns((prev) => {
      const updated = { ...prev };
      nextSegments.forEach((seg, idx) => {
        const summary = seg.recap || buildCleanRecap(seg.text, idx);
        if (!updated[seg.id]) {
          updated[seg.id] = {
            questionText: `Which statement best summarizes Segment ${idx + 1}?`,
            optionA: summary,
            optionB: 'An unrelated topic not covered in this segment.',
            optionC: '',
            correctAnswer: summary,
            explanation: `Key takeaway: ${summary}`,
          };
        }
      });
      return updated;
    });
  }

  async function runChunkPreview({
    file = uploadedFile,
    text = lectureText,
    words = targetWords,
    mode = breakMode,
    draftCheckIns = autoDraftCheckIns,
  } = {}) {
    setError('');
    setPublished(null);
    setEditingIndex(null);
    setSplittingIndex(null);

    const cleanedText = cleanTranscriptInput(text);

    if (!file && !cleanedText) {
      setSegments([]);
      return;
    }

    setExtracting(true);
    try {
      let rawChunkList = [];

      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        if (cleanedText) {
          formData.append('transcript', cleanedText);
        }
        formData.append('wordsPerChunk', String(words));

        const res = await fetch(`${SEGMENT_API}/uploadAndPreview`, {
          method: 'POST',
          body: formData,
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.message || 'Failed to extract and chunk uploaded file.');
        }
        const data = await res.json();
        setSourceType(data.sourceType || 'PDF');

        const cleanedExtracted = cleanTranscriptInput(data.extractedText || cleanedText);
        if (cleanedExtracted) {
          setLectureText(cleanedExtracted);
        }

        rawChunkList =
          mode === 'paragraph' && cleanedExtracted
            ? fallbackChunkText(cleanedExtracted, words, 'paragraph')
            : snapSegmentsToSentenceBoundaries(
                (data.segments || []).map((seg) => ({
                  ...seg,
                  text: cleanTranscriptInput(seg.text),
                })),
                words
              );
      } else {
        const res =
          mode === 'sentence'
            ? await fetch(`${SEGMENT_API}/previewTextChunks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: cleanedText, wordsPerChunk: words }),
              })
            : null;

        if (res && res.ok) {
          const apiList = await res.json();
          rawChunkList = snapSegmentsToSentenceBoundaries(
            (Array.isArray(apiList) ? apiList : []).map((seg) => ({
              ...seg,
              text: cleanTranscriptInput(seg.text),
            })),
            words
          );
        } else {
          rawChunkList = fallbackChunkText(cleanedText, words, mode);
        }
      }

      const normalized = (Array.isArray(rawChunkList) ? rawChunkList : [])
        .filter((s) => countWords(s.text) > 0)
        .map((s, idx) => {
          const cleanSegText = cleanTranscriptInput(s.text);
          const wc = countWords(cleanSegText);
          return {
            id: `seg-${idx + 1}-${Date.now()}`,
            recap: buildCleanRecap(cleanSegText, idx),
            text: cleanSegText,
            wordCount: wc,
            estimatedMinutes: estimateMinutes(wc),
            startTime: s.startTime ?? null,
            endTime: s.endTime ?? null,
          };
        });

      setSegments(normalized);
      seedDraftCheckIns(normalized, draftCheckIns);
    } catch (err) {
      if (!file && cleanedText) {
        const fallback = fallbackChunkText(cleanedText, words, mode).map((s, idx) => ({
          id: `seg-${idx + 1}-${Date.now()}`,
          ...s,
        }));
        setSegments(fallback);
        seedDraftCheckIns(fallback, draftCheckIns);
      } else {
        setError(err.message || 'Unable to process file.');
      }
    } finally {
      setExtracting(false);
    }
  }

  async function processSelectedFile(file) {
    if (!file) return;
    setError('');
<<<<<<< HEAD
    setPublished(null);
=======
>>>>>>> pr-34-chunking
    setUploadedFile(file);
    setFileName(file.name);

    const lower = file.name.toLowerCase();
    const isVideoOrCaption =
      file.type.startsWith('video/')
      || ['.mp4', '.webm', '.mov', '.mkv', '.avi', '.vtt', '.srt'].some((ext) =>
        lower.endsWith(ext)
      );
    setSourceType(isVideoOrCaption ? 'VIDEO' : 'PDF');

    if (!lessonTitle.trim()) {
      setLessonTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    if (
      file.type.startsWith('video/')
      || ['.mp4', '.webm', '.mov', '.mkv', '.avi'].some((ext) => lower.endsWith(ext))
    ) {
      if (!cleanTranscriptInput(lectureText)) {
        setError(
          'Video selected. Paste the video transcript in the box below or upload a .vtt/.srt file to auto-split into segments.'
        );
        return;
      }
    }

    await runChunkPreview({ file, text: lectureText, words: targetWords, mode: breakMode });
  }

  function handleFileInputChange(e) {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  }

  function handleTextChange(e) {
    const nextText = e.target.value;
    setError('');
    setPublished(null);
    setLectureText(nextText);
    setError('');
    const cleaned = cleanTranscriptInput(nextText);
    if (!cleaned) {
      setSegments([]);
      return;
    }
    const preview = fallbackChunkText(cleaned, targetWords, breakMode).map((s, idx) => ({
      id: `seg-${idx + 1}-${Date.now()}`,
      ...s,
    }));
    setSegments(preview);
    seedDraftCheckIns(preview, autoDraftCheckIns);
  }

  function handleMergeWithPrevious(index) {
    if (index <= 0 || index >= segments.length) return;
    setError('');
    setPublished(null);
    const prev = segments[index - 1];
    const curr = segments[index];
    const mergedText = `${prev.text} ${curr.text}`.replace(/\s+/g, ' ').trim();
    const wc = countWords(mergedText);

    const next = [...segments];
    next.splice(index - 1, 2, {
      ...prev,
      recap: buildCleanRecap(mergedText, index - 1),
      text: mergedText,
      wordCount: wc,
      estimatedMinutes: estimateMinutes(wc),
      endTime: curr.endTime ?? prev.endTime,
    });
    setSegments(next);
    setEditingIndex(null);
    setSplittingIndex(null);
  }

  function handleSplitAtSentence(segIndex, sentenceBoundaryIndex) {
    const target = segments[segIndex];
    if (!target) return;
    const sentences = splitSentencesClient(target.text);
    if (sentenceBoundaryIndex <= 0 || sentenceBoundaryIndex >= sentences.length) return;

    setError('');
    setPublished(null);
    const firstText = sentences.slice(0, sentenceBoundaryIndex).join(' ').trim();
    const secondText = sentences.slice(sentenceBoundaryIndex).join(' ').trim();
    const w1 = countWords(firstText);
    const w2 = countWords(secondText);

    const next = [...segments];
    next.splice(
      segIndex,
      1,
      {
        ...target,
        id: `${target.id}-a`,
        recap: buildCleanRecap(firstText, segIndex),
        text: firstText,
        wordCount: w1,
        estimatedMinutes: estimateMinutes(w1),
      },
      {
        ...target,
        id: `${target.id}-b`,
        recap: buildCleanRecap(secondText, segIndex + 1),
        text: secondText,
        wordCount: w2,
        estimatedMinutes: estimateMinutes(w2),
      }
    );
    setSegments(next);
    setSplittingIndex(null);
  }

  function handleUpdateSegmentField(index, field, value) {
    setError('');
    setPublished(null);
    setSegments((prev) =>
      prev.map((seg, idx) => {
        if (idx !== index) return seg;
        const updated = { ...seg, [field]: value };
        if (field === 'text') {
          const wc = countWords(value);
          updated.wordCount = wc;
          updated.estimatedMinutes = estimateMinutes(wc);
          updated.recap = buildCleanRecap(value, idx);
        }
        return updated;
      })
    );
  }

  function updateCheckInField(segId, field, value) {
    setError('');
    setPublished(null);
    setCheckInFeedback((prev) => {
      if (!prev[segId]) return prev;
      const next = { ...prev };
      delete next[segId];
      return next;
    });
    setCheckIns((prev) => ({
      ...prev,
      [segId]: {
        questionText: prev[segId]?.questionText || '',
        optionA: prev[segId]?.optionA || '',
        optionB: prev[segId]?.optionB || '',
        optionC: prev[segId]?.optionC || '',
        correctAnswer: prev[segId]?.correctAnswer || '',
        explanation: prev[segId]?.explanation || '',
        [field]: value,
      },
    }));
  }

  function handleSaveCheckInDraft(segId, segNumber) {
    const ci = checkIns[segId] || {};
    const qText = (ci.questionText || '').trim();
    const optA = (ci.optionA || '').trim();
    const optB = (ci.optionB || '').trim();
    const optC = (ci.optionC || '').trim();
    const answer = (ci.correctAnswer || '').trim();

    if (!qText) {
      setCheckInFeedback((prev) => ({
        ...prev,
        [segId]: { type: 'error', text: `Segment ${segNumber}: Question prompt is required.` },
      }));
      return;
    }
    if (!optA || !optB) {
      setCheckInFeedback((prev) => ({
        ...prev,
        [segId]: { type: 'error', text: `Segment ${segNumber}: Both Option A and Option B are required.` },
      }));
      return;
    }
    if (answer) {
      const validOptions = [optA, optB, optC].filter(Boolean).map((o) => o.toLowerCase());
      if (!validOptions.includes(answer.toLowerCase())) {
        setCheckInFeedback((prev) => ({
          ...prev,
          [segId]: {
            type: 'error',
            text: `Segment ${segNumber}: Correct answer must match Option A, Option B, or Option C.`,
          },
        }));
        return;
      }
    }

    setError('');
    setCheckInFeedback((prev) => ({
      ...prev,
      [segId]: {
        type: 'success',
        text: `Check-in question for Segment ${segNumber} saved.`,
      },
    }));
  }

  async function handleSaveSegments(e) {
    e.preventDefault();
    setError('');
    setPublished(null);

    const validationMsg = validateUploadForm({
      selectedCourseId,
      courseList,
      lessonTitle,
      segments,
      checkIns,
    });
    if (validationMsg) {
      return setError(validationMsg);
    }

    const targetCourse = courseList.find((c) => String(c.id) === String(selectedCourseId));
<<<<<<< HEAD
=======
    if (!targetCourse) {
      return setError('Please select a course from Assigned Courses.');
    }
    if (!lessonTitle.trim()) {
      return setError('Please enter a Lesson Title.');
    }
    const validSegments = segments.filter((s) => countWords(s.text) > 0);
    if (validSegments.length === 0) {
      return setError('Please upload a file or paste valid lecture text to generate segments first.');
    }
    if (countWords(cleanTranscriptInput(lectureText)) < MIN_MEANINGFUL_WORDS) {
      return setError(
        `Please provide at least ${MIN_MEANINGFUL_WORDS} words of lecture content before saving segments.`
      );
    }

>>>>>>> pr-34-chunking
    setSubmitting(true);

    try {
      const totalMinutes = validSegments.reduce(
        (sum, s) => sum + (s.estimatedMinutes || estimateMinutes(s.wordCount)),
        0
      );

      const lessonRes = await fetch(
        `${LESSON_API}/postNewLesson/${encodeURIComponent(targetCourse.id)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: lessonTitle.trim(),
            sourceType,
            sourceUrl: fileName || null,
            status: 'SEGMENTS_SUGGESTED',
            estimatedDuration: Math.max(1, totalMinutes),
          }),
        }
      );
      if (!lessonRes.ok) throw new Error('Failed to create lesson.');
      const createdLesson = await lessonRes.json();

      const draftsPayload = validSegments.map((s, idx) => {
        const cleanBody = cleanTranscriptInput(s.text);
        const wc = countWords(cleanBody);
        return {
          orderIndex: idx + 1,
          text: cleanBody,
          wordCount: wc,
          estimatedMinutes: estimateMinutes(wc),
          startTime: s.startTime ?? null,
          endTime: s.endTime ?? null,
        };
      });

      const saveRes = await fetch(
        `${SEGMENT_API}/saveReviewedSegments/${encodeURIComponent(createdLesson.id)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            segments: draftsPayload,
            fullText: cleanTranscriptInput(lectureText),
            publish: false,
          }),
        }
      );
      if (!saveRes.ok) throw new Error('Failed to save suggested segments.');
      const savedSegments = await saveRes.json();

      for (let i = 0; i < validSegments.length; i += 1) {
        const draftSeg = validSegments[i];
        const savedSeg = savedSegments[i];
        const ci = checkIns[draftSeg.id];
        if (savedSeg?.id && ci?.questionText?.trim() && ci?.optionA?.trim() && ci?.optionB?.trim()) {
          await fetch(`${CHECKIN_API}/postNewCheckIn/${encodeURIComponent(savedSeg.id)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              questionText: ci.questionText.trim(),
              optionA: ci.optionA.trim(),
              optionB: ci.optionB.trim(),
              optionC: ci.optionC?.trim() || null,
              correctAnswer: ci.correctAnswer?.trim() || ci.optionA.trim(),
              explanation: ci.explanation?.trim() || null,
            }),
          });
        }
      }

      await syncInstructorCoursesFromBackend(user?.id).catch((err) => { void err; });

      setPublished({
        courseId: targetCourse.id,
        lessonId: createdLesson.id,
        courseName: targetCourse.title,
        lessonTitle: createdLesson.title || lessonTitle.trim(),
        segmentCount: savedSegments.length,
        totalMinutes: Math.max(1, totalMinutes),
      });
    } catch (err) {
      setError(err?.message || 'Unable to save suggested segments.');
    } finally {
      setSubmitting(false);
    }
  }

  const backCourseId =
    selectedCourseId || (routeCourseId && routeCourseId !== 'default' ? routeCourseId : '');
  const cleanedWordCount = countWords(cleanTranscriptInput(lectureText));
  const totalWords = segments.reduce((sum, s) => sum + (s.wordCount || 0), 0);
  const totalMinutes = segments.reduce((sum, s) => sum + (s.estimatedMinutes || 0), 0);
  const qualityWarning = getInputQualityWarning(lectureText, segments);

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
<<<<<<< HEAD
        {loadingCourses ? (
          <div className="student-empty-box" role="status">
            Loading assigned courses...
=======
        <div className="student-breadcrumb-bar">
          <Link
            to={backCourseId ? `/instructor/courses/${backCourseId}` : '/instructor/dashboard'}
            className="student-back-link"
          >
            ◂ Back to Course Lessons
          </Link>
        </div>

        {published && (
          <div
            role="status"
            className="student-feedback-banner student-feedback-banner--right"
            style={{ marginBottom: '1rem' }}
          >
            <strong>Saved:</strong> {published.courseName} - {published.lessonTitle} (
            {published.segmentCount} segments, ~{published.totalMinutes} min).{' '}
            <Link
              to={`/instructor/courses/${published.courseId}/modules/${published.lessonId}/edit`}
              style={{ textDecoration: 'underline', fontWeight: 700 }}
            >
              Open in Segment Editor ▸
            </Link>
>>>>>>> pr-34-chunking
          </div>
        ) : courseList.length === 0 ? (
          <div className="student-empty-box">
            <p>No courses are assigned yet.</p>
          </div>
        ) : (
          <>
            <div className="student-breadcrumb-bar">
              <Link
                to={backCourseId ? `/instructor/courses/${backCourseId}` : '/instructor/dashboard'}
                className="student-back-link"
              >
                ◂ Back to {backCourseId ? 'Course Lessons' : 'Dashboard'}
              </Link>
            </div>

            {published && (
              <div
                role="status"
                className="student-feedback-banner student-feedback-banner--right"
                style={{ marginBottom: '1rem' }}
              >
                <strong>Saved:</strong> {published.courseName} - {published.lessonTitle} (
                {published.segmentCount} segments, ~{published.totalMinutes} min).
              </div>
            )}

            {error && (
              <div role="alert" className="step-auth-alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveSegments} noValidate>
              <section className="inst-upload-card">
                <h2 className="inst-upload-card__title">Upload Lecture Video or PDF Text</h2>
                <p className="inst-upload-card__subtitle">
                  Select a courses and upload a lecture.
                </p>

                <div className="inst-upload-row-two">
                  <div className="inst-field">
                    <label htmlFor="assigned-course-select" className="inst-label">
                      Assigned Courses *
                    </label>
                    <select
                      id="assigned-course-select"
                      className="inst-select"
                      value={selectedCourseId}
                      onChange={(e) => {
                        setSelectedCourseId(e.target.value);
                        setError('');
                        setPublished(null);
                      }}
                    >
                      {courseList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="inst-field">
                    <label htmlFor="lesson-title-input" className="inst-label">
                      Lesson Title *
                    </label>
                    <input
                      id="lesson-title-input"
                      type="text"
                      className="inst-input"
                      value={lessonTitle}
                      onChange={(e) => {
                        setLessonTitle(e.target.value);
                        setError('');
                        setPublished(null);
                      }}
                      placeholder="e.g., Lesson 1: Foundations of Memory"
                    />
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.vtt,.srt,video/*,text/plain,application/pdf"
                  style={{ display: 'none' }}
                  onChange={handleFileInputChange}
                />

<<<<<<< HEAD
                <div
                  role="button"
                  tabIndex={0}
                  className={`inst-upload-dropzone ${isDragging ? 'is-dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
=======
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.vtt,.srt,video/*,text/plain,application/pdf"
              style={{ display: 'none' }}
              onChange={handleFileInputChange}
            />

            <div
              role="button"
              tabIndex={0}
              className={`inst-upload-dropzone ${isDragging ? 'is-dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div className="inst-upload-dropzone__title">
                {fileName ? fileName : 'Drop lecture file here or click to browse'}
              </div>
              <div className="inst-upload-dropzone__sub">
                {fileName
                  ? `${sourceType} selected · Click to choose a different file`
                  : 'Supports .TXT / .MD notes & transcripts, or .PDF / .MP4 metadata'}
              </div>
            </div>

            <div className="inst-field" style={{ marginTop: '1.1rem' }}>
              <label htmlFor="lecture-text-input" className="inst-label">
                Lecture Text / Transcript ({cleanedWordCount} words) *
              </label>
              <textarea
                id="lecture-text-input"
                className="inst-textarea"
                rows={6}
                value={lectureText}
                onChange={handleTextChange}
                placeholder="Paste lecture transcript or PDF notes here to auto-split into ~250-word segments..."
              />
            </div>

            {qualityWarning && (
              <div role="status" className="student-feedback-banner" style={{ marginBottom: '0.9rem' }}>
                {qualityWarning}
              </div>
            )}

            <div className="inst-parsing-card">
              <div className="inst-parsing-card__title">Parsing Rules</div>

              <div className="inst-upload-row-two">
                <div className="inst-field">
                  <label htmlFor="target-length-select" className="inst-label">
                    Target segment length
                  </label>
                  <select
                    id="target-length-select"
                    className="inst-select"
                    value={targetWords}
                    onChange={(e) => {
                      const nextWords = Number(e.target.value);
                      setTargetWords(nextWords);
                      if (uploadedFile || cleanTranscriptInput(lectureText)) {
                        runChunkPreview({ words: nextWords });
                      }
                    }}
                  >
                    <option value={150}>~150 words (~1 min)</option>
                    <option value={250}>~250 words (Recommended)</option>
                    <option value={350}>~350 words (~2–3 min)</option>
                  </select>
                </div>

                <div className="inst-field">
                  <label htmlFor="break-points-select" className="inst-label">
                    Break points
                  </label>
                  <select
                    id="break-points-select"
                    className="inst-select"
                    value={breakMode}
                    onChange={(e) => {
                      const nextMode = e.target.value;
                      setBreakMode(nextMode);
                      if (uploadedFile || cleanTranscriptInput(lectureText)) {
                        runChunkPreview({ mode: nextMode });
                      }
                    }}
                  >
                    <option value="sentence">End of sentence (Recommended)</option>
                    <option value="paragraph">Paragraph breaks</option>
                  </select>
                </div>
              </div>

              <label className="inst-parsing-checkbox">
                <input
                  type="checkbox"
                  checked={autoDraftCheckIns}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoDraftCheckIns(checked);
                    if (checked && segments.length > 0) {
                      seedDraftCheckIns(segments, true);
>>>>>>> pr-34-chunking
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <div className="inst-upload-dropzone__title">
                    {fileName || 'Drop lecture file here or click to browse'}
                  </div>
                  <div className="inst-upload-dropzone__sub">
                    {fileName
                      ? `${sourceType} selected · Click to choose a different file`
                      : 'Supports .TXT / .MD notes & transcripts, or .PDF / .MP4 metadata'}
                  </div>
                </div>

                <div className="inst-field" style={{ marginTop: '1.1rem' }}>
                  <label htmlFor="lecture-text-input" className="inst-label">
                    Lecture Text / Transcript ({countWords(lectureText)} words) *
                  </label>
                  <textarea
                    id="lecture-text-input"
                    className="inst-textarea"
                    rows={6}
                    value={lectureText}
                    onChange={handleTextChange}
                    placeholder="Paste lecture transcript or PDF notes here to auto-split into ~250-word segments..."
                  />
                </div>

<<<<<<< HEAD
                <div className="inst-parsing-card">
                  <div className="inst-parsing-card__title">Parsing Rules</div>

                  <div className="inst-upload-row-two">
                    <div className="inst-field">
                      <label htmlFor="target-length-select" className="inst-label">
                        Target segment length
                      </label>
                      <select
                        id="target-length-select"
                        className="inst-select"
                        value={targetWords}
                        onChange={(e) => {
                          const nextWords = Number(e.target.value);
                          setTargetWords(nextWords);
                          if (uploadedFile || lectureText.trim()) {
                            runChunkPreview({ words: nextWords });
                          }
                        }}
                      >
                        <option value={150}>~150 words (~1 min)</option>
                        <option value={250}>~250 words (Recommended)</option>
                        <option value={350}>~350 words (~2–3 min)</option>
                      </select>
=======
        {segments.length > 0 && (
          <section className="inst-upload-card" style={{ marginTop: '1.25rem' }}>
            <div className="inst-seg-preview-header">
              <h2 className="inst-upload-card__title" style={{ margin: 0 }}>
                Suggested Segments &amp; Break Points ({segments.length})
              </h2>
              <span className="student-step-counter">
                {totalWords} words · ~{Math.max(1, totalMinutes)} min total
              </span>
            </div>

            <div className="inst-seg-preview-list">
              {segments.map((seg, idx) => {
                const sentences = splitSentencesClient(seg.text);
                const isEditing = editingIndex === idx;
                const isSplitting = splittingIndex === idx;
                const ci = checkIns[seg.id] || {};

                return (
                  <article key={seg.id} className="inst-seg-preview-item">
                    <div className="inst-seg-preview-header">
                      <div className="inst-seg-preview-meta">
                        <span className="inst-seg-preview-badge">Segment {idx + 1}</span>
                        <span className="student-step-counter">
                          {seg.wordCount} words · ~{seg.estimatedMinutes || 1} min
                        </span>
                        {seg.startTime != null && seg.endTime != null && (
                          <span className="student-step-counter">
                            · {Math.floor(seg.startTime)}s–{Math.ceil(seg.endTime)}s
                          </span>
                        )}
                      </div>

                      <div className="inst-seg-preview-meta">
                        {idx > 0 && (
                          <button
                            type="button"
                            className="student-ghost-btn student-ghost-btn--sm"
                            onClick={() => handleMergeWithPrevious(idx)}
                          >
                            Merge with prev
                          </button>
                        )}
                        {sentences.length > 1 && (
                          <button
                            type="button"
                            className="student-ghost-btn student-ghost-btn--sm"
                            onClick={() => setSplittingIndex(isSplitting ? null : idx)}
                          >
                            {isSplitting ? 'Cancel split' : 'Split break point'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="student-ghost-btn student-ghost-btn--sm"
                          onClick={() => setEditingIndex(isEditing ? null : idx)}
                        >
                          {isEditing ? 'Done' : 'Edit text'}
                        </button>
                      </div>
>>>>>>> pr-34-chunking
                    </div>

                    <div className="inst-field">
                      <label htmlFor="break-points-select" className="inst-label">
                        Break points
                      </label>
                      <select
                        id="break-points-select"
                        className="inst-select"
                        value={breakMode}
                        onChange={(e) => {
                          const nextMode = e.target.value;
                          setBreakMode(nextMode);
                          if (uploadedFile || lectureText.trim()) {
                            runChunkPreview({ mode: nextMode });
                          }
                        }}
                      >
                        <option value="sentence">End of sentence (Recommended)</option>
                        <option value="paragraph">Paragraph breaks</option>
                      </select>
                    </div>
                  </div>

                  <label className="inst-parsing-checkbox">
                    <input
                      type="checkbox"
                      checked={autoDraftCheckIns}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAutoDraftCheckIns(checked);
                        if (checked && segments.length > 0) {
                          seedDraftCheckIns(segments, true);
                        }
                      }}
                    />
                    <span>Auto-generate draft check-in questions</span>
                  </label>
                </div>

                <div className="inst-upload-footer">
                  <button
                    type="submit"
                    className="student-primary-btn"
                    disabled={submitting || extracting || segments.length === 0}
                  >
                    {extracting
                      ? 'Extracting & Chunking...'
                      : submitting
                        ? 'Saving Segments...'
                        : `Save ${segments.length} Suggested Segments`}
                  </button>
                </div>
              </section>
            </form>

            {segments.length > 0 && (
              <section className="inst-upload-card" style={{ marginTop: '1.25rem' }}>
                <div className="inst-seg-preview-header">
                  <h2 className="inst-upload-card__title" style={{ margin: 0 }}>
                    Suggested Segments &amp; Break Points ({segments.length})
                  </h2>
                  <span className="student-step-counter">
                    {totalWords} words · ~{totalMinutes} min total
                  </span>
                </div>

                <div className="inst-seg-preview-list">
                  {segments.map((seg, idx) => {
                    const sentences = splitSentencesClient(seg.text);
                    const isEditing = editingIndex === idx;
                    const isSplitting = splittingIndex === idx;
                    const ci = checkIns[seg.id] || {};
                    const ciStatus = checkInFeedback[seg.id];

                    return (
                      <article key={seg.id} className="inst-seg-preview-item">
                        <div className="inst-seg-preview-header">
                          <div className="inst-seg-preview-meta">
                            <span className="inst-seg-preview-badge">Segment {idx + 1}</span>
                            <span className="student-step-counter">
                              {seg.wordCount} words · ~{seg.estimatedMinutes} min
                            </span>
                            {seg.startTime != null && seg.endTime != null && (
                              <span className="student-step-counter">
                                · {Math.floor(seg.startTime)}s–{Math.ceil(seg.endTime)}s
                              </span>
                            )}
                          </div>

                          <div className="inst-seg-preview-meta">
                            {idx > 0 && (
                              <button
                                type="button"
                                className="student-ghost-btn student-ghost-btn--sm"
                                onClick={() => handleMergeWithPrevious(idx)}
                              >
                                Merge with prev
                              </button>
                            )}
                            {sentences.length > 1 && (
                              <button
                                type="button"
                                className="student-ghost-btn student-ghost-btn--sm"
                                onClick={() => setSplittingIndex(isSplitting ? null : idx)}
                              >
                                {isSplitting ? 'Cancel split' : 'Split break point'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="student-ghost-btn student-ghost-btn--sm"
                              onClick={() => setEditingIndex(isEditing ? null : idx)}
                            >
                              {isEditing ? 'Done' : 'Edit text'}
                            </button>
                          </div>
                        </div>

                        {isSplitting && (
                          <div className="inst-seg-split-box">
                            <div className="inst-label">
                              Choose a sentence boundary to split Segment {idx + 1}:
                            </div>
                            {sentences.slice(0, -1).map((sent, sIdx) => (
                              <div key={sIdx} className="inst-seg-split-row">
                                <p style={{ margin: '0 0 0.35rem', fontSize: '0.9rem' }}>{sent}</p>
                                <button
                                  type="button"
                                  className="student-ghost-btn student-ghost-btn--sm"
                                  onClick={() => handleSplitAtSentence(idx, sIdx + 1)}
                                >
                                  ✂ Split after sentence {sIdx + 1}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {isEditing ? (
                          <div className="inst-field">
                            <label htmlFor={`seg-edit-${seg.id}`} className="inst-label">
                              Segment {idx + 1} Text
                            </label>
                            <textarea
                              id={`seg-edit-${seg.id}`}
                              className="inst-textarea"
                              value={seg.text}
                              onChange={(e) => handleUpdateSegmentField(idx, 'text', e.target.value)}
                            />
                          </div>
                        ) : (
                          <p className="inst-seg-preview-body">{seg.text}</p>
                        )}

                        {autoDraftCheckIns && (
                          <details className="inst-seg-checkin-details">
                            <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
                              Draft Check-in Question for Segment {idx + 1}
                            </summary>
                            <div style={{ marginTop: '0.75rem' }}>
                              <div className="inst-field">
                                <label htmlFor={`ci-q-${seg.id}`} className="inst-label">
                                  Question prompt
                                </label>
                                <input
                                  id={`ci-q-${seg.id}`}
                                  type="text"
                                  className="inst-input"
                                  placeholder="Question prompt..."
                                  value={ci.questionText || ''}
                                  onChange={(e) =>
                                    updateCheckInField(seg.id, 'questionText', e.target.value)
                                  }
                                />
                              </div>

                              <div className="inst-upload-row-two">
                                <div className="inst-field">
                                  <label htmlFor={`ci-a-${seg.id}`} className="inst-label">
                                    Option A
                                  </label>
                                  <input
                                    id={`ci-a-${seg.id}`}
                                    type="text"
                                    className="inst-input"
                                    placeholder="Option A (correct answer)"
                                    value={ci.optionA || ''}
                                    onChange={(e) =>
                                      updateCheckInField(seg.id, 'optionA', e.target.value)
                                    }
                                  />
                                </div>
                                <div className="inst-field">
                                  <label htmlFor={`ci-b-${seg.id}`} className="inst-label">
                                    Option B
                                  </label>
                                  <input
                                    id={`ci-b-${seg.id}`}
                                    type="text"
                                    className="inst-input"
                                    placeholder="Option B"
                                    value={ci.optionB || ''}
                                    onChange={(e) =>
                                      updateCheckInField(seg.id, 'optionB', e.target.value)
                                    }
                                  />
                                </div>
                              </div>

                              <div className="inst-upload-row-two">
                                <div className="inst-field">
                                  <label htmlFor={`ci-ans-${seg.id}`} className="inst-label">
                                    Correct answer (optional)
                                  </label>
                                  <input
                                    id={`ci-ans-${seg.id}`}
                                    type="text"
                                    className="inst-input"
                                    placeholder="Defaults to Option A"
                                    value={ci.correctAnswer || ''}
                                    onChange={(e) =>
                                      updateCheckInField(seg.id, 'correctAnswer', e.target.value)
                                    }
                                  />
                                </div>
                                <div className="inst-field">
                                  <label htmlFor={`ci-exp-${seg.id}`} className="inst-label">
                                    Explanation
                                  </label>
                                  <input
                                    id={`ci-exp-${seg.id}`}
                                    type="text"
                                    className="inst-input"
                                    placeholder="Explanation..."
                                    value={ci.explanation || ''}
                                    onChange={(e) =>
                                      updateCheckInField(seg.id, 'explanation', e.target.value)
                                    }
                                  />
                                </div>
                              </div>

                              {ciStatus && (
                                <p
                                  role={ciStatus.type === 'error' ? 'alert' : 'status'}
                                  className={
                                    ciStatus.type === 'error'
                                      ? 'step-auth-alert'
                                      : 'step-auth-status'
                                  }
                                  style={{ marginTop: '0.65rem' }}
                                >
                                  {ciStatus.text}
                                </p>
                              )}

                              <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="student-soft-btn"
                                  onClick={() => handleSaveCheckInDraft(seg.id, idx + 1)}
                                >
                                  Save Check-in Question
                                </button>
                              </div>
                            </div>
                          </details>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}