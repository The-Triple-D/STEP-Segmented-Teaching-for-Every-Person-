import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createChunkedModuleFromUpload,
  getInstructorCourses
} from '../context/instructorStore';
import '../styles/instructor.css';

export default function InstructorUpload() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [courses] = useState(() => getInstructorCourses());
  const course = courses.find((c) => c.id === courseId) || courses[0];

  const [moduleTitle, setModuleTitle] = useState('');
  const [targetLength, setTargetLength] = useState('250');
  const [breakPoints, setBreakPoints] = useState('sentence');
  const [autoGenerateQuestions, setAutoGenerateQuestions] = useState(true);

  const [selectedFileName, setSelectedFileName] = useState('');
  const [stage, setStage] = useState('idle'); // 'idle' | 'processing' | 'done'
  const [processingStep, setProcessingStep] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (stage !== 'processing') return undefined;

    const isVideo = /\.(mp4|mov|mp3|wav)$/i.test(selectedFileName);
    const breakLabel =
      breakPoints === 'sentence'
        ? 'sentence boundaries'
        : breakPoints === 'paragraph'
        ? 'paragraph breaks'
        : 'topic transitions';

    setProcessingStep(
      isVideo
        ? `Transcribing video audio & splitting at ${breakLabel} (~${targetLength} words)...`
        : `Extracting text from slides & splitting at ${breakLabel} (~${targetLength} words)...`
    );

    const timer = window.setTimeout(() => {
      const { courses: updatedCourses, createdModuleId } =
        createChunkedModuleFromUpload(course.id, selectedFileName, moduleTitle, {
          targetLength: Number(targetLength),
          breakPoints,
          autoGenerateQuestions
        });

      const updatedCourse = updatedCourses.find((c) => c.id === course.id);
      const createdMod = updatedCourse?.modules.find((m) => m.id === createdModuleId);

      setCreatedResult({
        moduleId: createdModuleId,
        moduleTitle: createdMod?.title || 'New Module',
        segmentCount: createdMod?.segments?.length || 3,
        targetLength
      });
      setStage('done');
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [stage, selectedFileName, course.id, moduleTitle, targetLength, breakPoints, autoGenerateQuestions]);

  const startChunking = (fileName) => {
    setSelectedFileName(fileName);
    setStage('processing');
  };

  return (
    <div className="student-page">
      <main id="main-content" className="student-container" tabIndex={-1}>
        <div className="inst-course-switcher">
          <label htmlFor="upload-course-select" className="student-step-counter">
            Target course:
          </label>
          <select
            id="upload-course-select"
            className="student-search-input student-search-input--sm"
            value={course.id}
            onChange={(e) => {
              setStage('idle');
              setCreatedResult(null);
              navigate(`/instructor/courses/${e.target.value}/upload`);
            }}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <section className="inst-editor-card" aria-labelledby="upload-magic-heading">
          <div>
            <h2 id="upload-magic-heading" className="student-h2">
              Upload Lecture Video or PDF Slides
            </h2>
            <p className="student-subtitle" style={{ marginTop: '0.25rem' }}>
              Upload a full lecture once — STEP automatically transcribes, splits at sentence
              boundaries (~250 words each), and drafts check-in prompts.
            </p>
          </div>

          <div className="inst-field">
            <label htmlFor="new-module-title" className="inst-label">
              Module title (optional — auto-detected from file name if blank)
            </label>
            <input
              id="new-module-title"
              type="text"
              className="inst-input"
              placeholder="e.g., Problem Solving & Heuristics"
              value={moduleTitle}
              disabled={stage === 'processing'}
              onChange={(e) => setModuleTitle(e.target.value)}
            />
          </div>

          {stage === 'idle' && (
            <>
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
                  if (file) startChunking(file.name);
                }}
              >
                <strong>Drop lecture file here or click to browse</strong>
                <span>Supports .MP4 lecture recordings, .PDF slide decks, or .TXT notes</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.mp4,.mp3"
                  className="student-sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) startChunking(file.name);
                  }}
                />
              </div>

              {/* Parsing Rules Settings Panel */}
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
                      onChange={(e) => setTargetLength(e.target.value)}
                    >
                      <option value="250">~250 words (Recommended)</option>
                      <option value="200">~200 words (Shorter bursts)</option>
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
                      onChange={(e) => setBreakPoints(e.target.value)}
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
            </>
          )}

          {stage === 'processing' && (
            <div className="inst-processing-box" role="status" aria-live="polite">
              <div className="inst-spinner" aria-hidden="true" />
              <div>
                <strong>Processing {selectedFileName}</strong>
                <p className="student-subtitle">{processingStep}</p>
              </div>
            </div>
          )}

          {stage === 'done' && createdResult && (
            <div className="inst-success-box" role="status">
              <div>
                <strong>
                  Lecture parsed. {createdResult.segmentCount} segments generated at ~
                  {createdResult.targetLength} words each.
                </strong>
                <p className="student-subtitle" style={{ marginTop: '0.25rem' }}>
                  Created <strong>{createdResult.moduleTitle}</strong> — ready for your quick
                  quality review.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="student-primary-btn"
                  onClick={() =>
                    navigate(
                      `/instructor/courses/${course.id}/modules/${createdResult.moduleId}/edit`
                    )
                  }
                >
                  Review Segments ▸
                </button>

                <button
                  type="button"
                  className="student-ghost-btn"
                  onClick={() => {
                    setStage('idle');
                    setCreatedResult(null);
                    setModuleTitle('');
                  }}
                >
                  Upload another file
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}