import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { USE_MOCK, courses as mockCourses } from '../data/mockData.js'
import { useAuth } from '../context/useAuth.js'
import './InstructorUpload.css'

const COURSE_API = 'http://localhost:8080/course/api'
const LESSON_API = 'http://localhost:8080/lesson/api'
const SEGMENT_API = 'http://localhost:8080/segment/api'

const TRANSITION_START =
  /^(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|next|finally|lastly|however|therefore|in summary|to summarize|for example|for instance|in addition|moreover|meanwhile|as a result|on the other hand|overall)\b[,:]?/i

const WEAK_RECAP_START =
  /^(?:and then|so for|so we have|so this|now,?\s*(?:this|that|for)|this one|the number of|moving on|i mean|wait,?\s*let'?s|you\s+(?:add|commit|pull|push|check|need|can|have|are)\b)/i

const DEFINITION_CUE =
  /\b(?:is defined as|refers to|means that|consists of|is the process of|is a type of|is used to)\b/i

const COMMON_ABBREV =
  /\b(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|sr|jr|inc|corp|fig|no|vol|dept|approx|a\.m|p\.m)\.\s*$/i

function countWords(text) {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

function collapseStutters(text) {
  return text
    .replace(/\b([A-Za-z0-9]+)(?:[\s,]+)\1\b/gi, '$1')
    .replace(/\b([A-Za-z0-9]+)(?:[\s,]+)\1\b/gi, '$1')
}

function cleanText(raw) {
  const withoutNoise = raw
    .replace(/\r\n/g, '\n')
    .replace(/^#+\s*/gm, '')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*[-–—]\s*(?:\d{1,2}:\d{2}(?::\d{2})?|end)\b/gi, '')
    .replace(/\b[A-Za-z]\.\s*(?=\n|$)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return collapseStutters(withoutNoise)
}

function splitSentences(text) {
  const tokens = text.match(/[^.!?]+(?:[.!?]+|$)/g) || []
  const sentences = []
  let carry = ''

  for (const rawToken of tokens) {
    const chunk = rawToken.replace(/\s+/g, ' ').trim()
    if (!chunk) continue

    const combined = carry ? `${carry} ${chunk}` : chunk
    const endsWithDecimal = /\d\.\s*$/.test(combined)
    const endsWithAbbrev = COMMON_ABBREV.test(combined)
    const singleInitial = /\b[A-Z]\.\s*$/.test(combined)

    if (endsWithDecimal || endsWithAbbrev || singleInitial) {
      carry = combined
    } else {
      if (combined.length > 2) {
        sentences.push(combined)
      }
      carry = ''
    }
  }

  if (carry.trim().length > 2) {
    sentences.push(carry.trim())
  }

  return sentences
}

function cleanPointText(sentence) {
  const trimmed = collapseStutters(
    sentence
      .replace(/^(?:to recap,?|to recall,?|and then,?|now,?|so,?|also,?|again,?|moving on,?)\s+/i, '')
      .trim()
  )
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

function extractSingleSentence(text) {
  const cleaned = cleanPointText(text)
  if (!cleaned) return ''
  const match = cleaned.match(/^.+?[.!?](?=\s|$)/)
  return (match ? match[0] : cleaned).trim()
}

function groupIntoStudyPoints(sentences) {
  const points = []
  let buffer = []
  let bufferWords = 0

  for (const rawSentence of sentences) {
    const sentence = cleanPointText(rawSentence)
    if (!sentence) continue

    const words = countWords(sentence)
    const startsWithTransition = TRANSITION_START.test(sentence)
    const hasColonStructure = /^[^:]{2,40}:\s+\S+/.test(sentence)

    if (
      buffer.length > 0 &&
      (startsWithTransition || hasColonStructure || bufferWords + words > 36)
    ) {
      points.push(buffer.join(' '))
      buffer = [sentence]
      bufferWords = words
    } else {
      buffer.push(sentence)
      bufferWords += words
    }
  }

  if (buffer.length > 0) {
    points.push(buffer.join(' '))
  }

  return points
}

function pickTopRecapSentence(sentences) {
  if (sentences.length === 0) return ''
  const candidates = sentences
    .map((s) => extractSingleSentence(s))
    .filter(Boolean)

  if (candidates.length === 0) return ''
  if (candidates.length === 1) return candidates[0]

  const freq = new Map()
  for (const s of candidates) {
    const tokens = s.toLowerCase().match(/\b[a-z]{5,}\b/g) || []
    for (const token of tokens) {
      freq.set(token, (freq.get(token) || 0) + 1)
    }
  }

  let bestSentence = candidates[0]
  let bestScore = -999

  candidates.forEach((candidate, idx) => {
    const words = candidate.toLowerCase().match(/\b[a-z]{4,}\b/g) || []
    const wordCount = countWords(candidate)
    if (wordCount < 5) return

    const termScore =
      words.reduce((sum, w) => sum + (freq.get(w) > 1 ? freq.get(w) : 0), 0) /
      Math.max(1, words.length)

    const positionBonus = idx === 0 ? 0.55 : idx === 1 ? 0.25 : 0
    const definitionBonus = DEFINITION_CUE.test(candidate) ? 0.8 : 0
    const lengthBonus = wordCount >= 8 && wordCount <= 24 ? 0.35 : 0
    const weakStartPenalty = WEAK_RECAP_START.test(candidate) ? -0.85 : 0
    const incompletePenalty = /[.!?]$/.test(candidate) ? 0 : -0.9

    const totalScore =
      termScore +
      positionBonus +
      definitionBonus +
      lengthBonus +
      weakStartPenalty +
      incompletePenalty

    if (totalScore > bestScore) {
      bestScore = totalScore
      bestSentence = candidate
    }
  })

  return bestSentence
}

function mergeShortBuckets(buckets, minWords = 45) {
  if (buckets.length <= 1) return buckets

  const result = [...buckets]
  let i = 0
  while (i < result.length) {
    const wc = countWords(result[i].join(' '))
    if (wc < minWords && result.length > 1) {
      if (i > 0) {
        result[i - 1] = [...result[i - 1], ...result[i]]
        result.splice(i, 1)
        i = Math.max(0, i - 1)
        continue
      } else {
        result[1] = [...result[0], ...result[1]]
        result.splice(0, 1)
        continue
      }
    }
    i += 1
  }

  return result
}

function buildCards(rawText, targetWords = 120) {
  const cleaned = cleanText(rawText)
  if (!cleaned) return []

  const overallEndsWithPunctuation = /[.!?]$/.test(cleaned)
  const paragraphs = cleaned.split(/\n\s*\n/).filter(Boolean)
  const tolerance = Math.max(20, Math.round(targetWords * 0.2))
  let buckets = []

  for (const para of paragraphs) {
    const sentences = splitSentences(para)
    let current = []
    let currentWords = 0

    for (const s of sentences) {
      const w = countWords(s)
      const nearTarget = currentWords >= targetWords * 0.75
      const shouldSplitOnCue = nearTarget && TRANSITION_START.test(s)

      if (current.length > 0 && (shouldSplitOnCue || currentWords + w > targetWords + tolerance)) {
        buckets.push(current)
        current = [s]
        currentWords = w
      } else {
        current.push(s)
        currentWords += w
      }
    }

    if (current.length > 0) {
      buckets.push(current)
    }
  }

  buckets = mergeShortBuckets(buckets, 45)

  return buckets.map((groupSentences, idx) => {
    const fullText = groupSentences.join(' ')
    const isLastCard = idx === buckets.length - 1
    const isCutOff = isLastCard && !overallEndsWithPunctuation

    return {
      id: `card-${idx + 1}`,
      index: idx + 1,
      recap: pickTopRecapSentence(groupSentences),
      points: groupIntoStudyPoints(groupSentences),
      fullText,
      wordCount: countWords(fullText),
      isCutOff,
    }
  })
}

export default function InstructorUpload() {
  const { user } = useAuth() || {}
  const [courseList, setCourseList] = useState(() => (USE_MOCK ? mockCourses : []))
  const [loadingCourses, setLoadingCourses] = useState(!USE_MOCK)
  const [selectedCourseId, setSelectedCourseId] = useState(() =>
    USE_MOCK && mockCourses?.[0]?.id ? String(mockCourses[0].id) : ''
  )
  const [newCourseTitle, setNewCourseTitle] = useState('')
  const [newCourseDescription, setNewCourseDescription] = useState('')
  const [lessonTitle, setLessonTitle] = useState('')
  const [lectureText, setLectureText] = useState('')
  const [fileName, setFileName] = useState('')
  const [targetWords, setTargetWords] = useState(120)
  const [viewMode, setViewMode] = useState('all')
  const [activeCardIdx, setActiveCardIdx] = useState(0)
  const [expandedCards, setExpandedCards] = useState({})
  const [mergedIntoPrev, setMergedIntoPrev] = useState({})
  const [recapOverrides, setRecapOverrides] = useState({})
  const [editingRecapId, setEditingRecapId] = useState(null)
  const [teacherPrompts, setTeacherPrompts] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [published, setPublished] = useState(null)

  useEffect(() => {
    if (USE_MOCK) return
    let active = true

    async function fetchCourses() {
      setLoadingCourses(true)
      try {
        const res = await fetch(`${COURSE_API}/getAllCourses`)
        if (!res.ok) throw new Error('Failed to load courses.')
        const data = await res.json()
        if (!active) return
        const list = Array.isArray(data) ? data : []
        setCourseList(list)
        if (list.length > 0) {
          setSelectedCourseId((prev) => prev || String(list[0].id))
        }
      } catch {
        if (active) {
          setError('Could not load courses from the server. Check if Spring Boot is running.')
        }
      } finally {
        if (active) setLoadingCourses(false)
      }
    }

    fetchCourses()
    return () => {
      active = false
    }
  }, [])

  const rawCards = buildCards(lectureText, targetWords)

  const shapedCards = []
  for (const card of rawCards) {
    if (mergedIntoPrev[card.id] && shapedCards.length > 0) {
      const prev = shapedCards[shapedCards.length - 1]
      const combinedPoints = [...prev.points, ...card.points]
      shapedCards[shapedCards.length - 1] = {
        ...prev,
        points: combinedPoints,
        fullText: `${prev.fullText} ${card.fullText}`.trim(),
        wordCount: prev.wordCount + card.wordCount,
        isCutOff: card.isCutOff,
      }
    } else {
      shapedCards.push({ ...card })
    }
  }

  const cards = shapedCards.map((card, idx) => {
    const activeRecap = recapOverrides[card.id] ?? card.recap
    const normalizedRecap = activeRecap.trim().toLowerCase()
    const filteredPoints = card.points.filter(
      (pt) => pt.trim().toLowerCase() !== normalizedRecap
    )

    return {
      ...card,
      index: idx + 1,
      recap: activeRecap,
      hasCustomRecap: card.id in recapOverrides,
      points: filteredPoints.length > 0 ? filteredPoints : card.points,
    }
  })

  const hasShapingChanges =
    Object.keys(mergedIntoPrev).length > 0 || Object.keys(recapOverrides).length > 0

  const safeActiveIdx = Math.min(activeCardIdx, Math.max(0, cards.length - 1))
  const visibleCards = viewMode === 'single' && cards.length > 0 ? [cards[safeActiveIdx]] : cards

  function resetShaping(nextText) {
    setLectureText(nextText)
    setActiveCardIdx(0)
    setExpandedCards({})
    setMergedIntoPrev({})
    setRecapOverrides({})
    setEditingRecapId(null)
    setTeacherPrompts({})
    setPublished(null)
  }

  function resetCardEditsOnly() {
    setMergedIntoPrev({})
    setRecapOverrides({})
    setEditingRecapId(null)
    setPublished(null)
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setFileName(file.name)
    try {
      resetShaping(await file.text())
    } catch {
      setError('Could not read that file. Please use a .txt file or paste text directly.')
    }
  }

  function handleMergeWithPrev(cardId) {
    setPublished(null)
    setMergedIntoPrev((prev) => ({ ...prev, [cardId]: true }))
  }

  async function handlePublish(e) {
    e.preventDefault()
    setError('')

    const trimmedNewCourse = newCourseTitle.trim()
    const existingCourse = courseList.find((c) => String(c.id) === String(selectedCourseId))
    const courseName = trimmedNewCourse || existingCourse?.title || ''

    if (!courseName) return setError('Please select a course or enter a new course title.')
    if (!lessonTitle.trim()) return setError('Please enter a lesson title.')
    if (!cards.length) return setError('Please paste lecture text or upload a .txt file first.')

    const totalWords = countWords(lectureText)
    const estimatedDuration = Math.max(1, Math.round(totalWords / 150))

    if (USE_MOCK) {
      setPublished({
        courseName,
        lessonTitle: lessonTitle.trim(),
        cardCount: cards.length,
        totalWords,
        targetWords,
      })
      return
    }

    setSubmitting(true)
    try {
      let targetCourseId = existingCourse?.id || ''

      if (trimmedNewCourse) {
        const courseRes = await fetch(`${COURSE_API}/postNewCourse`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instructorId: user?.id || null,
            title: trimmedNewCourse,
            description: newCourseDescription.trim(),
          }),
        })
        if (!courseRes.ok) throw new Error('Failed to create course.')
        const createdCourse = await courseRes.json()
        targetCourseId = createdCourse.id
        setCourseList((prev) => [...prev, createdCourse])
        setSelectedCourseId(String(createdCourse.id))
        setNewCourseTitle('')
        setNewCourseDescription('')
      }

      const lessonRes = await fetch(`${LESSON_API}/postNewLesson/${encodeURIComponent(targetCourseId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: lessonTitle.trim(),
          sourceType: 'PDF',
          status: 'PUBLISHED',
          estimatedDuration,
        }),
      })
      if (!lessonRes.ok) throw new Error('Failed to create lesson.')
      const createdLesson = await lessonRes.json()

      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i]
        const promptText = (teacherPrompts[card.id] || '').trim()
        const segmentPayload = {
          orderIndex: i + 1,
          text: promptText
            ? `${card.recap}\n\n${card.fullText}\n\nCheck-in: ${promptText}`
            : `${card.recap}\n\n${card.fullText}`,
          wordCount: card.wordCount,
          estimatedMinutes: Math.max(1, Math.round(card.wordCount / 150)),
        }

        const segRes = await fetch(
          `${SEGMENT_API}/postNewSegment/${encodeURIComponent(createdLesson.id)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(segmentPayload),
          }
        )
        if (!segRes.ok) throw new Error(`Failed to save Study Card ${i + 1}.`)
      }

      setPublished({
        courseId: targetCourseId,
        lessonId: createdLesson.id,
        courseName,
        lessonTitle: createdLesson.title || lessonTitle.trim(),
        cardCount: cards.length,
        totalWords,
        targetWords,
      })
    } catch (err) {
      setError(err?.message || 'Unable to save lesson to the server.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="upload-page">
      <div className="upload-panel upload-panel--spaced">
        <div className="upload-header">
          <div>
            <h1 className="upload-title">Instructor Course &amp; Lesson Upload</h1>
            <p className="upload-subtitle">
              Create bite-sized study cards, review key recaps, and publish directly to your course.
            </p>
          </div>
          <Link to="/courses" className="upload-back-link">Back to courses</Link>
        </div>

        <form onSubmit={handlePublish} className="upload-form">
          <div>
            <label htmlFor="course-select" className="upload-field-label">Course</label>
            <select
              id="course-select"
              value={selectedCourseId}
              disabled={loadingCourses || Boolean(newCourseTitle.trim())}
              onChange={(e) => { setSelectedCourseId(e.target.value); setPublished(null) }}
              className="upload-control upload-select"
            >
              <option value="" className="upload-option">
                {loadingCourses ? 'Loading courses...' : '-- Choose an existing course --'}
              </option>
              {courseList.map((c) => (
                <option key={c.id} value={c.id} className="upload-option">{c.title}</option>
              ))}
            </select>
          </div>

          <div className="upload-grid-two">
            <div>
              <label htmlFor="new-course" className="upload-field-label">Or create a new course</label>
              <input
                id="new-course"
                type="text"
                value={newCourseTitle}
                onChange={(e) => { setNewCourseTitle(e.target.value); setPublished(null) }}
                placeholder="e.g., CSIT321 Software Engineering"
                className="upload-control"
              />
            </div>

            {newCourseTitle.trim() && (
              <div>
                <label htmlFor="new-course-desc" className="upload-field-label">Course description (optional)</label>
                <input
                  id="new-course-desc"
                  type="text"
                  value={newCourseDescription}
                  onChange={(e) => { setNewCourseDescription(e.target.value); setPublished(null) }}
                  placeholder="Short course overview..."
                  className="upload-control"
                />
              </div>
            )}
          </div>

          <div className="upload-grid-two">
            <div>
              <label htmlFor="lesson-title" className="upload-field-label">Lesson title</label>
              <input
                id="lesson-title"
                type="text"
                value={lessonTitle}
                onChange={(e) => { setLessonTitle(e.target.value); setPublished(null) }}
                placeholder="e.g., Lesson 1: Core Concepts"
                className="upload-control"
              />
            </div>

            <div>
              <label htmlFor="split-size" className="upload-field-label">Card density target</label>
              <select
                id="split-size"
                value={targetWords}
                onChange={(e) => {
                  setTargetWords(Number(e.target.value))
                  resetCardEditsOnly()
                }}
                className="upload-control upload-select"
              >
                <option value={90} className="upload-option">~90 words (Lightest)</option>
                <option value={120} className="upload-option">~120 words (Bite-sized)</option>
                <option value={180} className="upload-option">~180 words (Standard)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="text-file" className="upload-field-label">Upload text file (.txt)</label>
            <input
              id="text-file"
              type="file"
              accept=".txt,.md,text/plain"
              onChange={handleFileChange}
              className="upload-file-input"
            />
            {fileName && <p className="upload-file-meta">Loaded: <strong>{fileName}</strong></p>}
          </div>

          <div>
            <label htmlFor="lecture-notes" className="upload-field-label">
              Paste lecture text ({countWords(lectureText)} words)
            </label>
            <textarea
              id="lecture-notes"
              rows={6}
              value={lectureText}
              onChange={(e) => resetShaping(e.target.value)}
              placeholder="Paste lecture notes or leave blank lines between sections..."
              className="upload-control"
            />
          </div>

          {error && (
            <div role="alert" className="upload-error">
              {error}
            </div>
          )}

          <div className="upload-actions">
            <button
              type="submit"
              disabled={submitting}
              className="upload-btn upload-btn--primary"
            >
              {submitting ? 'Publishing...' : 'Publish Lesson'}
            </button>
            {lectureText && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setFileName('')
                  setError('')
                  resetShaping('')
                }}
                className="upload-btn upload-btn--secondary"
              >
                Clear text
              </button>
            )}
          </div>
        </form>
      </div>

      {published && (
        <div role="status" className="upload-panel upload-published">
          <strong>Published:</strong> {published.courseName} — {published.lessonTitle} ({published.cardCount} study cards saved, {published.totalWords} words total)
          {published.lessonId && (
            <div className="upload-published-link-wrap">
              <Link to={`/lessons/${published.lessonId}`} className="upload-published-link">Open published lesson</Link>
            </div>
          )}
        </div>
      )}

      <div className="upload-panel">
        <div className="preview-header">
          <h2 className="preview-heading">Study Card Preview ({cards.length})</h2>
          {cards.length > 0 && (
            <div className="preview-mode-group">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`preview-mode-btn${viewMode === 'all' ? ' preview-mode-btn--active' : ''}`}
              >
                All cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`preview-mode-btn${viewMode === 'single' ? ' preview-mode-btn--active' : ''}`}
              >
                One at a time
              </button>
              {hasShapingChanges && (
                <button
                  type="button"
                  onClick={resetCardEditsOnly}
                  className="preview-mode-btn"
                >
                  Reset edits
                </button>
              )}
            </div>
          )}
        </div>

        {viewMode === 'single' && cards.length > 0 && (
          <div className="preview-pager">
            <button
              type="button"
              disabled={safeActiveIdx === 0}
              onClick={() => setActiveCardIdx((i) => Math.max(0, i - 1))}
              className="preview-pager-btn"
            >
              Previous card
            </button>
            <span>
              Card <strong>{safeActiveIdx + 1}</strong> of <strong>{cards.length}</strong>
            </span>
            <button
              type="button"
              disabled={safeActiveIdx >= cards.length - 1}
              onClick={() => setActiveCardIdx((i) => Math.min(cards.length - 1, i + 1))}
              className="preview-pager-btn"
            >
              Next card
            </button>
          </div>
        )}

        {cards.length === 0 ? (
          <p className="preview-empty">No study cards yet. Paste notes or upload a .txt file above to preview.</p>
        ) : (
          <div className="preview-card-list">
            {visibleCards.map((card) => {
              const isExpanded = Boolean(expandedCards[card.id])
              const visiblePoints = isExpanded ? card.points : card.points.slice(0, 3)
              const hiddenCount = Math.max(0, card.points.length - 3)
              const isEditingRecap = editingRecapId === card.id

              return (
                <article
                  key={card.id}
                  className="study-card"
                >
                  <div className="study-card-top">
                    <strong>Study Card {card.index}</strong>
                    <div className="study-card-meta">
                      <span>{card.wordCount} words</span>
                      {card.index > 1 && (
                        <button
                          type="button"
                          onClick={() => handleMergeWithPrev(card.id)}
                          className="study-card-chip-btn"
                        >
                          Merge with prev
                        </button>
                      )}
                    </div>
                  </div>

                  {card.recap && (
                    <div className="study-recap-box">
                      <div className="study-recap-header">
                        <strong>Key Recap:</strong>
                        <div className="study-recap-actions">
                          <button
                            type="button"
                            onClick={() => setEditingRecapId(isEditingRecap ? null : card.id)}
                            className="study-mini-btn"
                          >
                            {isEditingRecap ? 'Done' : 'Edit recap'}
                          </button>
                          {card.hasCustomRecap && (
                            <button
                              type="button"
                              onClick={() =>
                                setRecapOverrides((prev) => {
                                  const next = { ...prev }
                                  delete next[card.id]
                                  return next
                                })
                              }
                              className="study-mini-btn"
                            >
                              Auto recap
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingRecap ? (
                        <input
                          type="text"
                          value={card.recap}
                          onChange={(e) =>
                            setRecapOverrides((prev) => ({ ...prev, [card.id]: e.target.value }))
                          }
                          className="upload-control study-recap-input"
                        />
                      ) : (
                        <p className="study-recap-text">{card.recap}</p>
                      )}
                    </div>
                  )}

                  <ul className="study-points-list">
                    {visiblePoints.map((pt, i) => (
                      <li key={i}>
                        <span>{pt}</span>{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setRecapOverrides((prev) => ({ ...prev, [card.id]: pt }))
                            setEditingRecapId(null)
                          }}
                          className="study-use-recap-btn"
                        >
                          Use as recap
                        </button>
                      </li>
                    ))}
                  </ul>

                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedCards((prev) => ({ ...prev, [card.id]: !prev[card.id] }))}
                      className="study-expand-btn"
                    >
                      {isExpanded ? 'Show fewer points' : `Show ${hiddenCount} more point${hiddenCount > 1 ? 's' : ''}`}
                    </button>
                  )}

                  {card.isCutOff && (
                    <p className="study-cutoff-note">
                      Note: Pasted text ends mid-sentence at the end of this card.
                    </p>
                  )}

                  <div>
                    <label htmlFor={`prompt-${card.id}`} className="study-prompt-label">
                      Optional check-in prompt
                    </label>
                    <input
                      id={`prompt-${card.id}`}
                      type="text"
                      value={teacherPrompts[card.id] || ''}
                      onChange={(e) => setTeacherPrompts((prev) => ({ ...prev, [card.id]: e.target.value }))}
                      placeholder="Quick question or reminder for learners..."
                      className="upload-control study-prompt-input"
                    />
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}