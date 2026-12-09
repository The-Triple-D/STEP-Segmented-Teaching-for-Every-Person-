package com.csit321G6.tripleD.step.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.BreakIterator;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.csit321G6.tripleD.step.entity.FormatKind;
import com.csit321G6.tripleD.step.entity.LessonEntity;
import com.csit321G6.tripleD.step.entity.LessonFormatEntity;
import com.csit321G6.tripleD.step.entity.LessonStatus;
import com.csit321G6.tripleD.step.entity.SegmentEntity;
import com.csit321G6.tripleD.step.entity.SourceType;
import com.csit321G6.tripleD.step.repository.LessonFormatRepository;
import com.csit321G6.tripleD.step.repository.LessonRepository;
import com.csit321G6.tripleD.step.repository.SegmentRepository;

@Service
public class SegmentService {

    private static final int DEFAULT_TARGET_WORDS = 250;
    private static final double WORDS_PER_MINUTE = 150.0;
    private static final Path VIDEO_UPLOAD_DIR = Paths.get("uploads", "videos");

    private static final Pattern TIMESTAMP_LINE_PATTERN = Pattern.compile(
            "(?:(\\d{1,2}):)?(\\d{2}):(\\d{2})[.,](\\d{3})\\s*-->\\s*(?:(\\d{1,2}):)?(\\d{2}):(\\d{2})[.,](\\d{3})");

    @Autowired
    private SegmentRepository segmentRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonFormatRepository lessonFormatRepository;

    public record SegmentPreviewDto(
            int orderIndex,
            String recap,
            String text,
            int wordCount,
            int estimatedMinutes,
            Double startTime,
            Double endTime
    ) {}

    public record FileChunkPreviewResponse(
            String sourceType,
            String fileName,
            String mediaUrl,
            String extractedText,
            int totalWords,
            int estimatedTotalMinutes,
            List<SegmentPreviewDto> segments
    ) {}

    public record SegmentDraftDto(
            Integer orderIndex,
            String text,
            Integer wordCount,
            Integer estimatedMinutes,
            Double startTime,
            Double endTime,
            List<SegmentEntity.KeyPointItem> keyPoints,
            List<SegmentEntity.FlashcardItem> flashcards
    ) {}

    private record TimedCue(double startSeconds, double endSeconds, String text) {}

    public SegmentEntity createSegment(String lessonId, SegmentEntity segment) {
        LessonEntity lesson = lessonRepository.findById(lessonId).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson " + lessonId + " does not exist"));
        validate(segment);
        segment.setId(null);
        segment.setLesson(lesson);
        fillLength(segment);
        return segmentRepository.save(segment);
    }

    public List<SegmentEntity> getAllSegments() {
        return segmentRepository.findAll();
    }

    public SegmentEntity getSegmentById(String id) {
        return segmentRepository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Segment " + id + " does not exist"));
    }

    public List<SegmentEntity> getSegmentsByLesson(String lessonId) {
        if (!lessonRepository.existsById(lessonId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson " + lessonId + " does not exist");
        }
        return segmentRepository.findByLesson_IdOrderByOrderIndexAsc(lessonId);
    }

    public SegmentEntity updateSegment(String id, SegmentEntity details) {
        SegmentEntity segment = getSegmentById(id);
        validate(details);
        segment.setOrderIndex(details.getOrderIndex());
        segment.setText(details.getText());
        segment.setKeyPoints(details.getKeyPoints());
        segment.setFlashcards(details.getFlashcards());
        segment.setStartTime(details.getStartTime());
        segment.setEndTime(details.getEndTime());
        segment.setWordCount(details.getWordCount());
        segment.setEstimatedMinutes(details.getEstimatedMinutes());
        fillLength(segment);
        return segmentRepository.save(segment);
    }

    public String deleteSegment(String id) {
        getSegmentById(id);
        segmentRepository.deleteById(id);
        return "Segment " + id + " is successfully deleted!";
    }

    public List<SegmentPreviewDto> previewChunksFromText(String rawText, Integer targetWordsPerChunk) {
        if (rawText == null || rawText.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Text to chunk cannot be empty.");
        }

        int targetWords = resolveTargetWords(targetWordsPerChunk);
        List<TimedCue> cues = parseTimedTranscriptCues(rawText);
        if (!cues.isEmpty()) {
            return chunkTimedCues(cues, targetWords);
        }

        return chunkPlainSentences(rawText, targetWords);
    }

    public FileChunkPreviewResponse extractAndPreviewFile(
            MultipartFile file,
            String transcriptText,
            Integer targetWordsPerChunk
    ) {
        int targetWords = resolveTargetWords(targetWordsPerChunk);
        String fileName = (file != null && file.getOriginalFilename() != null)
                ? file.getOriginalFilename().trim()
                : "";
        String lowerName = fileName.toLowerCase(Locale.ROOT);

        String sourceType = "PDF";
        String mediaUrl = null;
        String extractedText = "";

        if (file != null && !file.isEmpty()) {
            if (lowerName.endsWith(".pdf")) {
                sourceType = "PDF";
                extractedText = extractPdfText(file);
            } else if (lowerName.endsWith(".vtt") || lowerName.endsWith(".srt")) {
                sourceType = "VIDEO";
                extractedText = readUtf8(file);
            } else if (isVideoFile(lowerName, file.getContentType())) {
                sourceType = "VIDEO";
                mediaUrl = storeUploadedVideo(file);
                if (transcriptText != null && !transcriptText.trim().isEmpty()) {
                    extractedText = transcriptText.trim();
                } else {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Please upload a .vtt/.srt caption file or paste the lecture transcript alongside the video.");
                }
            } else {
                sourceType = "PDF";
                extractedText = readUtf8(file);
            }
        } else if (transcriptText != null && !transcriptText.trim().isEmpty()) {
            sourceType = !parseTimedTranscriptCues(transcriptText).isEmpty() ? "VIDEO" : "PDF";
            extractedText = transcriptText.trim();
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please upload a PDF/video/transcript file or paste lesson text.");
        }

        if (extractedText.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No readable text could be extracted from the uploaded file.");
        }

        List<SegmentPreviewDto> segments = previewChunksFromText(extractedText, targetWords);
        int totalWords = segments.stream().mapToInt(SegmentPreviewDto::wordCount).sum();
        int estimatedTotalMinutes = Math.max(1, (int) Math.ceil(totalWords / WORDS_PER_MINUTE));

        return new FileChunkPreviewResponse(
                sourceType,
                fileName,
                mediaUrl,
                extractedText,
                totalWords,
                estimatedTotalMinutes,
                segments
        );
    }

    @Transactional
    public List<SegmentEntity> saveReviewedSegments(
            String lessonId,
            List<SegmentDraftDto> drafts,
            String fullTranscriptOrText,
            boolean publish
    ) {
        if (drafts == null || drafts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "At least one segment is required.");
        }

        LessonEntity lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lesson not found with id: " + lessonId));

        List<SegmentEntity> existing = segmentRepository.findByLesson_IdOrderByOrderIndexAsc(lessonId);
        if (!existing.isEmpty()) {
            segmentRepository.deleteAll(existing);
        }

        List<SegmentEntity> savedSegments = new ArrayList<>();
        int totalMinutes = 0;

        for (int i = 0; i < drafts.size(); i++) {
            SegmentDraftDto draft = drafts.get(i);
            if (draft == null || draft.text() == null || draft.text().isBlank()) {
                continue;
            }

            String clean = draft.text().trim();
            int words = (draft.wordCount() != null && draft.wordCount() > 0)
                    ? draft.wordCount()
                    : countWords(clean);
            int estMinutes = (draft.estimatedMinutes() != null && draft.estimatedMinutes() > 0)
                    ? draft.estimatedMinutes()
                    : Math.max(1, (int) Math.ceil(words / WORDS_PER_MINUTE));

            SegmentEntity entity = new SegmentEntity();
            entity.setLesson(lesson);
            entity.setOrderIndex(i + 1);
            entity.setText(clean);
            entity.setKeyPoints(draft.keyPoints());
            entity.setFlashcards(draft.flashcards());
            entity.setWordCount(words);
            entity.setEstimatedMinutes(estMinutes);
            entity.setStartTime(draft.startTime());
            entity.setEndTime(draft.endTime());

            savedSegments.add(segmentRepository.save(entity));
            totalMinutes += estMinutes;
        }

        lesson.setEstimatedDuration(Math.max(1, totalMinutes));
        lesson.setStatus(publish ? LessonStatus.PUBLISHED : LessonStatus.SEGMENTS_CONFIRMED);
        lessonRepository.save(lesson);

        if (fullTranscriptOrText != null && !fullTranscriptOrText.isBlank()) {
            LessonFormatEntity format = new LessonFormatEntity();
            format.setLesson(lesson);
            format.setFormatKind(lesson.getSourceType() == SourceType.VIDEO
                    ? FormatKind.TRANSCRIPT
                    : FormatKind.TEXT);
            format.setContent(fullTranscriptOrText.trim());
            lessonFormatRepository.save(format);
        }

        return savedSegments;
    }

    @Transactional
    public List<SegmentEntity> chunkLessonText(String lessonId, String rawText, Integer targetWordsPerChunk) {
        List<SegmentPreviewDto> previews = previewChunksFromText(rawText, targetWordsPerChunk);
        List<SegmentDraftDto> drafts = previews.stream()
                .map(p -> new SegmentDraftDto(
                        p.orderIndex(),
                        p.text(),
                        p.wordCount(),
                        p.estimatedMinutes(),
                        p.startTime(),
                        p.endTime(),
                        List.of(),
                        List.of()))
                .toList();
        return saveReviewedSegments(lessonId, drafts, rawText, false);
    }

    public String buildLessonWebVtt(String lessonId) {
        if (!lessonRepository.existsById(lessonId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson " + lessonId + " does not exist");
        }

        List<LessonFormatEntity> formats = lessonFormatRepository.findByLesson_Id(lessonId);
        for (LessonFormatEntity f : formats) {
            if (f.getFormatKind() == FormatKind.TRANSCRIPT && f.getContent() != null) {
                List<TimedCue> cues = parseTimedTranscriptCues(f.getContent());
                if (!cues.isEmpty()) {
                    StringBuilder vtt = new StringBuilder("WEBVTT\n\n");
                    int idx = 1;
                    for (TimedCue cue : cues) {
                        vtt.append(idx++).append('\n')
                           .append(formatVttTimestamp(cue.startSeconds()))
                           .append(" --> ")
                           .append(formatVttTimestamp(cue.endSeconds()))
                           .append('\n')
                           .append(cue.text())
                           .append("\n\n");
                    }
                    return vtt.toString();
                }
            }
        }

        List<SegmentEntity> segments = segmentRepository.findByLesson_IdOrderByOrderIndexAsc(lessonId);
        StringBuilder vtt = new StringBuilder("WEBVTT\n\n");
        double cursor = 0.0;
        int cueIdx = 1;

        for (SegmentEntity seg : segments) {
            String rawText = seg.getText() == null ? "" : seg.getText().trim();
            if (rawText.isEmpty()) continue;

            double segStart = seg.getStartTime() != null ? seg.getStartTime() : cursor;
            double segDuration = (seg.getEndTime() != null && seg.getEndTime() > segStart)
                    ? (seg.getEndTime() - segStart)
                    : Math.max(4.0, (seg.getEstimatedMinutes() != null ? seg.getEstimatedMinutes() : 1) * 60.0);

            List<String> sentences = splitIntoSentences(rawText);
            if (sentences.isEmpty()) sentences = List.of(rawText);

            int totalWords = Math.max(1, countWords(rawText));
            double localTime = segStart;

            for (String sentence : sentences) {
                int sWords = Math.max(1, countWords(sentence));
                double slice = Math.max(2.0, segDuration * ((double) sWords / totalWords));
                vtt.append(cueIdx++).append('\n')
                   .append(formatVttTimestamp(localTime))
                   .append(" --> ")
                   .append(formatVttTimestamp(localTime + slice))
                   .append('\n')
                   .append(sentence)
                   .append("\n\n");
                localTime += slice;
            }
            cursor = Math.max(cursor + segDuration, localTime);
        }

        return vtt.toString();
    }

    private String formatVttTimestamp(double totalSeconds) {
        long millisTotal = Math.max(0L, Math.round(totalSeconds * 1000.0));
        long hours = millisTotal / 3_600_000L;
        long mins = (millisTotal % 3_600_000L) / 60_000L;
        long secs = (millisTotal % 60_000L) / 1000L;
        long ms = millisTotal % 1000L;
        return String.format(Locale.US, "%02d:%02d:%02d.%03d", hours, mins, secs, ms);
    }

    private String storeUploadedVideo(MultipartFile file) {
        try {
            Files.createDirectories(VIDEO_UPLOAD_DIR);
            String original = file.getOriginalFilename() == null ? "lecture.mp4" : file.getOriginalFilename();
            String safeName = UUID.randomUUID() + "-" + original.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path destination = VIDEO_UPLOAD_DIR.resolve(safeName);
            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
            return "/segment/api/videos/" + safeName;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded video file.");
        }
    }

    private List<SegmentPreviewDto> chunkPlainSentences(String rawText, int targetWords) {
        String normalized = rawText
                .replace("\r\n", "\n")
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();

        List<String> sentences = splitIntoSentences(normalized);
        List<SegmentPreviewDto> result = new ArrayList<>();

        StringBuilder currentChunk = new StringBuilder();
        int currentWords = 0;
        int minMergeThreshold = Math.max(40, targetWords / 4);
        int order = 1;

        for (String sentence : sentences) {
            int sentenceWords = countWords(sentence);
            if (sentenceWords == 0) continue;

            if (currentWords > 0 && currentWords + sentenceWords > targetWords) {
                String chunkStr = currentChunk.toString().trim();
                result.add(toPreviewDto(order++, chunkStr, null, null));
                currentChunk = new StringBuilder(sentence);
                currentWords = sentenceWords;
            } else {
                if (currentChunk.length() > 0) {
                    currentChunk.append(' ');
                }
                currentChunk.append(sentence);
                currentWords += sentenceWords;
            }
        }

        if (currentChunk.length() > 0) {
            String trailing = currentChunk.toString().trim();
            if (!result.isEmpty() && countWords(trailing) < minMergeThreshold) {
                SegmentPreviewDto prev = result.remove(result.size() - 1);
                String merged = prev.text() + " " + trailing;
                result.add(toPreviewDto(prev.orderIndex(), merged, prev.startTime(), prev.endTime()));
            } else {
                result.add(toPreviewDto(order, trailing, null, null));
            }
        }

        return result;
    }

    private List<SegmentPreviewDto> chunkTimedCues(List<TimedCue> cues, int targetWords) {
        List<SegmentPreviewDto> result = new ArrayList<>();
        StringBuilder currentChunk = new StringBuilder();
        int currentWords = 0;
        Double chunkStart = null;
        Double chunkEnd = null;
        int order = 1;

        for (TimedCue cue : cues) {
            int cueWords = countWords(cue.text());
            if (cueWords == 0) continue;

            boolean endsSentence = cue.text().matches(".*[.!?][\"')\\]]?$");
            if (currentWords > 0 && currentWords + cueWords > targetWords && endsSentence) {
                result.add(toPreviewDto(order++, currentChunk.toString().trim(), chunkStart, chunkEnd));
                currentChunk = new StringBuilder(cue.text());
                currentWords = cueWords;
                chunkStart = cue.startSeconds();
                chunkEnd = cue.endSeconds();
            } else {
                if (chunkStart == null) {
                    chunkStart = cue.startSeconds();
                }
                if (currentChunk.length() > 0) {
                    currentChunk.append(' ');
                }
                currentChunk.append(cue.text());
                currentWords += cueWords;
                chunkEnd = cue.endSeconds();
            }
        }

        if (currentChunk.length() > 0) {
            result.add(toPreviewDto(order, currentChunk.toString().trim(), chunkStart, chunkEnd));
        }

        return result;
    }

    private SegmentPreviewDto toPreviewDto(int orderIndex, String text, Double startTime, Double endTime) {
        int words = countWords(text);
        int estimatedMinutes = Math.max(1, (int) Math.ceil(words / WORDS_PER_MINUTE));
        List<String> sentences = splitIntoSentences(text);
        String recap = sentences.isEmpty() ? text : sentences.get(0);
        return new SegmentPreviewDto(orderIndex, recap, text, words, estimatedMinutes, startTime, endTime);
    }

    private List<String> splitIntoSentences(String text) {
        List<String> sentences = new ArrayList<>();
        BreakIterator iterator = BreakIterator.getSentenceInstance(Locale.US);
        iterator.setText(text);
        int start = iterator.first();
        for (int end = iterator.next(); end != BreakIterator.DONE; start = end, end = iterator.next()) {
            String s = text.substring(start, end).replaceAll("\\s+", " ").trim();
            if (!s.isEmpty()) {
                sentences.add(s);
            }
        }
        return sentences;
    }

    private List<TimedCue> parseTimedTranscriptCues(String rawText) {
        List<TimedCue> cues = new ArrayList<>();
        String[] lines = rawText.replace("\r\n", "\n").split("\n");

        Double currentStart = null;
        Double currentEnd = null;
        StringBuilder cueText = new StringBuilder();

        for (String rawLine : lines) {
            String line = rawLine.trim();
            Matcher m = TIMESTAMP_LINE_PATTERN.matcher(line);
            if (m.find()) {
                if (currentStart != null && cueText.length() > 0) {
                    cues.add(new TimedCue(currentStart, currentEnd, cueText.toString().trim()));
                }
                currentStart = parseSeconds(m.group(1), m.group(2), m.group(3), m.group(4));
                currentEnd = parseSeconds(m.group(5), m.group(6), m.group(7), m.group(8));
                cueText = new StringBuilder();
            } else if (line.isEmpty()) {
                if (currentStart != null && cueText.length() > 0) {
                    cues.add(new TimedCue(currentStart, currentEnd, cueText.toString().trim()));
                    currentStart = null;
                    currentEnd = null;
                    cueText = new StringBuilder();
                }
            } else if (currentStart != null && !line.matches("^\\d+$") && !line.equalsIgnoreCase("WEBVTT")) {
                String cleanCaption = line.replaceAll("<[^>]+>", "").trim();
                if (!cleanCaption.isEmpty()) {
                    if (cueText.length() > 0) cueText.append(' ');
                    cueText.append(cleanCaption);
                }
            }
        }

        if (currentStart != null && cueText.length() > 0) {
            cues.add(new TimedCue(currentStart, currentEnd, cueText.toString().trim()));
        }

        return cues;
    }

    private double parseSeconds(String hours, String mins, String secs, String millis) {
        int h = (hours != null && !hours.isEmpty()) ? Integer.parseInt(hours) : 0;
        int m = Integer.parseInt(mins);
        int s = Integer.parseInt(secs);
        int ms = Integer.parseInt(millis);
        return h * 3600.0 + m * 60.0 + s + (ms / 1000.0);
    }

    private String extractPdfText(MultipartFile file) {
        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read PDF file. Ensure it contains selectable text and is not password-protected.");
        }
    }

    private String readUtf8(MultipartFile file) {
        try {
            return new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to read uploaded file.");
        }
    }

    private boolean isVideoFile(String lowerFileName, String contentType) {
        if (contentType != null && contentType.toLowerCase(Locale.ROOT).startsWith("video/")) {
            return true;
        }
        return lowerFileName.endsWith(".mp4")
                || lowerFileName.endsWith(".webm")
                || lowerFileName.endsWith(".mov")
                || lowerFileName.endsWith(".mkv")
                || lowerFileName.endsWith(".avi");
    }

    private int resolveTargetWords(Integer targetWordsPerChunk) {
        if (targetWordsPerChunk == null || targetWordsPerChunk < 50) {
            return DEFAULT_TARGET_WORDS;
        }
        return Math.min(targetWordsPerChunk, 1000);
    }

    private int countWords(String text) {
        if (text == null || text.isBlank()) return 0;
        return text.trim().split("\\s+").length;
    }

    private void validate(SegmentEntity segment) {
        if (segment.getOrderIndex() == null || segment.getOrderIndex() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Order index is required and must be 1 or higher");
        }
        if (segment.getText() == null || segment.getText().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Text is required");
        }
        if (segment.getStartTime() != null && segment.getEndTime() != null
                && segment.getEndTime() < segment.getStartTime()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time cannot be before start time");
        }
    }

    private void fillLength(SegmentEntity segment) {
        int words = countWords(segment.getText());
        if (segment.getWordCount() == null) {
            segment.setWordCount(words);
        }
        if (segment.getEstimatedMinutes() == null) {
            segment.setEstimatedMinutes(Math.max(1, (int) Math.ceil(words / WORDS_PER_MINUTE)));
        }
    }
}