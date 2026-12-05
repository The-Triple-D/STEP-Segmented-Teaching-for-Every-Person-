# STEP (Segmented Teaching for Every Person)

STEP (Segmented Teaching for Every Person) is a web-based learning platform designed to complement an existing LMS. It transforms long lecture videos and text-heavy PDFs into short, structured, and accessible micro-lessons with quick check-in questions, multi-format delivery, and calm progress tracking, helping college students with diverse learning needs and attention challenges start, sustain focus, and retain what they learn.

---

## Pain Point

College students who struggle to sustain focus or process dense, unstructured course materials often lose attention and miss key concepts because traditional LMS platforms rely heavily on static resources such as text-heavy PDFs and long lecture videos. Without clear structure, natural stopping points, or immediate feedback, these formats make it harder to initiate tasks, maintain engagement, and retain what was covered, leading to digital fatigue and incomplete coursework. Meanwhile, interactive tools that attempt to improve engagement often lack essential accessibility support, such as screen reader compatibility, full keyboard navigation, and captioning, or introduce distracting, time-pressured mechanics that overwhelm learners with sensory or cognitive sensitivities.

---

## Users

### Primary Users
- **College Students:** Learners who benefit from structured, self-paced micro-lessons and customizable display settings to stay focused and follow through on coursework. Every feature is available to all students by default without requiring personal disclosure.

### Secondary Users
- **Instructors:** Educators who upload lecture videos and PDFs, review and adjust suggested segment break points, manage check-in questions, and provide concise text summaries, flashcards, and key-point details.

### Also Served
Students who rely on assistive technology or alternative formats, including:
- Screen reader users
- Keyboard-only users
- Students who depend on captions, searchable transcripts, or text-to-speech

---

## Proposed Solution

### How a Lesson Works
Instead of opening a 50-minute lecture or a 40-page PDF all at once, the student sees a short, structured segment with an estimated completion time. Behind the scenes, the system suggests natural break points roughly every 250 words at sentence boundaries, and the instructor reviews and refines them before publishing. The student watches, reads, or listens for a few minutes, answers one quick check-in question, and receives immediate explanatory feedback before moving forward, with the ability to pause and resume exactly where they left off.

### Multiple Formats
Because learners process information differently and sensory or cognitive preferences can vary from day to day, students can switch at any moment between:
- **Watch:** Captioned video playback with a searchable, timestamped transcript.
- **Read:** Full segment text or a concise summary with built-in text-to-speech and playback speed controls.
- **Listen:** Audio playback with live captions, word-by-word tracking, and adjustable speed (`0.75x`–`2x`).

Display preferences, including font size (`85%`–`160%`), line spacing (`1.0`–`3.0`), high contrast, and low-stimulation mode, persist automatically across courses so the content adapts to the learner.

### Calm Progress Tracking
Motivation is supported through quiet, self-paced visibility of progress. Students track completed segments, maintain a daily study streak, view their weekly rhythm, earn effort-based points (`+10` per completed segment), and unlock milestone badges for consistency. The design deliberately avoids leaderboards, countdown timers, and flashing effects so progress feels like steady, calm momentum.

### Accessible by Design
The interface is built to align with **Web Content Accessibility Guidelines (WCAG) 2.1 Level AA**. Students who navigate by keyboard, use screen readers, or rely on captions and high-contrast themes can complete every activity, from lesson playback and searchable transcripts to check-in questions and progress tracking, independently.

---

## Summary of Functional Requirements

### Must-Have
- **Semi-Automatic Content Chunking**
  - Lets instructors upload lecture videos and PDFs and automatically suggests short segments of approximately 250 words each, extracting text from video transcripts or PDF content and breaking at sentence boundaries.
  - Allows instructors to review, edit, merge, or split suggested break points, displaying estimated duration per segment.
- **Check-in Questions and Resume**
  - Ends every lesson segment with a quick check-in question that provides immediate explanatory feedback, allowing students to pause and resume exactly where they left off.
- **Captions and Searchable Transcripts**
  - Displays captions by default for video content and provides a searchable transcript with clickable timestamps.
- **WCAG 2.1 Level AA-Aligned Interface**
  - Supports full keyboard navigation, screen reader compatibility, high-contrast mode, and adjustable text scaling.
- **Automatic Progress Tracking**
  - Automatically tracks completed segments across courses and displays progress on a personal dashboard.

### Should-Have
- **Text-to-Speech and Concise Text Version**
  - Offers browser-based text-to-speech with adjustable playback speed (`0.75x`–`2x`) and one-click switching between `Watch`, `Read` (full text or concise summary), and `Listen`.
- **Calm Gamified Tracking**
  - Provides daily streaks, a weekly activity tracker, effort-based points, and milestone badges without timers, leaderboards, or flashing effects.
- **Low-Stimulation Setting**
  - Lets students disable UI animations, transitions, hover transforms, smooth scrolling, backdrop blurs, and automatic media playback.
- **Saved Display and Format Preferences**
  - Persists font size (`85%`–`160%`), line spacing (`1.0`–`3.0`), high contrast, low stimulation, and preferred lesson format (`Read`, `Listen`, or `Watch`) across courses without requiring disclosure.
- **PDF Flashcards and Expandable Details**
  - Includes interactive flip flashcards and expandable detail accordions beneath each segment's key-point summaries.

### Nice-to-Have
- **Visual Summaries:** Allow instructors to attach diagrams, mind maps, or infographics as an additional visual format.
- **Instructor Drop-Off Dashboard:** Display segment completion and drop-off analytics to help instructors identify dense sections to shorten.
- **In-App Reminders:** Provide customizable, gentle reminders to continue unfinished lessons with user-controlled timing and frequency.
- **Spaced Review Questions:** Resurface short review questions from earlier lessons over time to strengthen retention.

---

## Stack

- **Frontend:** React, Vite, HTML, CSS, JavaScript
- **Backend:** Java, Spring Boot
- **Database:** MySQL
- **PDF Text Extraction:** Apache PDFBox
- **Captions & Transcripts:** WebVTT / Timestamped Transcript Parsing
- **Text-to-Speech:** Web Speech API
- **Accessibility Testing:** Keyboard Navigation, Screen Reader (NVDA / VoiceOver), Browser DevTools & Lighthouse Accessibility Audits

---

## Team

- **Din, Jake Renzo**
- **Docena, Shakira Marie**
- **Gemal, Deanne Romar**

---

## Setup Steps

### Prerequisites
- **Java Development Kit (JDK):** 17 or higher
- **Node.js & npm:** Node.js 18+
- **MySQL:** MySQL Server 8.0+

### 1. Clone the Repository
```bash
git clone [https://github.com/](https://github.com/)<your-org-or-username>/STEP-Segmented-Teaching-for-Every-Person-.git
cd STEP-Segmented-Teaching-for-Every-Person-
```
### 2. Configure the Database
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/step_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC
spring.datasource.username=your_mysql_username
spring.datasource.password=your_mysql_password
spring.jpa.hibernate.ddl-auto=update
```

### 3. Run Backend and Frontend
- **Backend:**
cd src/backend >> 
./mvnw spring-boot:run

- **Frontend:**
cd src/frontend
npm install >> 
npm run dev

# Task Board Link

[STEP Task Board] - https://app.clickup.com/1300430000010259/v/s/1300430000048692
