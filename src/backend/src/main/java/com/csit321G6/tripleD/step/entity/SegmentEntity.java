package com.csit321G6.tripleD.step.entity;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "segments")
public class SegmentEntity {

    public record KeyPointItem(String summary, String detail) {}

    public record FlashcardItem(String front, String back) {}

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne
    @JoinColumn(name = "lesson_id", nullable = false)
    @JsonIgnore
    private LessonEntity lesson;

    private Integer orderIndex;

    @Column(columnDefinition = "TEXT")
    private String text;

    @Column(name = "key_points_json", columnDefinition = "TEXT")
    @JsonIgnore
    private String keyPointsJson;

    @Column(name = "flashcards_json", columnDefinition = "TEXT")
    @JsonIgnore
    private String flashcardsJson;

    private Double startTime;
    private Double endTime;
    private Integer wordCount;
    private Integer estimatedMinutes;

    @JsonProperty(value = "lessonId", access = JsonProperty.Access.READ_ONLY)
    public String getLessonId() {
        return lesson == null ? null : lesson.getId();
    }

    @Transient
    public List<KeyPointItem> getKeyPoints() {
        if (keyPointsJson == null || keyPointsJson.isBlank()) {
            return List.of();
        }
        List<KeyPointItem> result = new ArrayList<>();
        for (String obj : splitJsonObjects(keyPointsJson)) {
            String summary = extractJsonString(obj, "summary");
            String detail = extractJsonString(obj, "detail");
            String cleanSummary = summary == null ? "" : summary.trim();
            String cleanDetail = detail == null ? "" : detail.trim();
            if (!cleanSummary.isEmpty() || !cleanDetail.isEmpty()) {
                result.add(new KeyPointItem(cleanSummary, cleanDetail.isEmpty() ? null : cleanDetail));
            }
        }
        return result;
    }

    @Transient
    public void setKeyPoints(List<KeyPointItem> keyPoints) {
        if (keyPoints == null || keyPoints.isEmpty()) {
            this.keyPointsJson = null;
            return;
        }
        List<String> items = new ArrayList<>();
        for (KeyPointItem kp : keyPoints) {
            if (kp == null) continue;
            String summary = kp.summary() == null ? "" : kp.summary().trim();
            String detail = kp.detail() == null ? "" : kp.detail().trim();
            if (!summary.isEmpty() || !detail.isEmpty()) {
                String detailJson = detail.isEmpty() ? "null" : "\"" + escapeJson(detail) + "\"";
                items.add("{\"summary\":\"" + escapeJson(summary) + "\",\"detail\":" + detailJson + "}");
            }
        }
        this.keyPointsJson = items.isEmpty() ? null : "[" + String.join(",", items) + "]";
    }

    @Transient
    public List<FlashcardItem> getFlashcards() {
        if (flashcardsJson == null || flashcardsJson.isBlank()) {
            return List.of();
        }
        List<FlashcardItem> result = new ArrayList<>();
        for (String obj : splitJsonObjects(flashcardsJson)) {
            String front = extractJsonString(obj, "front");
            String back = extractJsonString(obj, "back");
            String cleanFront = front == null ? "" : front.trim();
            String cleanBack = back == null ? "" : back.trim();
            if (!cleanFront.isEmpty() && !cleanBack.isEmpty()) {
                result.add(new FlashcardItem(cleanFront, cleanBack));
            }
        }
        return result;
    }

    @Transient
    public void setFlashcards(List<FlashcardItem> flashcards) {
        if (flashcards == null || flashcards.isEmpty()) {
            this.flashcardsJson = null;
            return;
        }
        List<String> items = new ArrayList<>();
        for (FlashcardItem card : flashcards) {
            if (card == null) continue;
            String front = card.front() == null ? "" : card.front().trim();
            String back = card.back() == null ? "" : card.back().trim();
            if (!front.isEmpty() && !back.isEmpty()) {
                items.add("{\"front\":\"" + escapeJson(front) + "\",\"back\":\"" + escapeJson(back) + "\"}");
            }
        }
        this.flashcardsJson = items.isEmpty() ? null : "[" + String.join(",", items) + "]";
    }

    private static List<String> splitJsonObjects(String jsonArray) {
        List<String> objects = new ArrayList<>();
        String trimmed = jsonArray.trim();
        if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
            return objects;
        }
        boolean inQuotes = false;
        boolean escaped = false;
        int depth = 0;
        int objStart = -1;

        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (escaped) {
                escaped = false;
                continue;
            }
            if (c == '\\' && inQuotes) {
                escaped = true;
                continue;
            }
            if (c == '"') {
                inQuotes = !inQuotes;
                continue;
            }
            if (!inQuotes) {
                if (c == '{') {
                    if (depth == 0) {
                        objStart = i;
                    }
                    depth++;
                } else if (c == '}') {
                    depth--;
                    if (depth == 0 && objStart >= 0) {
                        objects.add(trimmed.substring(objStart, i + 1));
                        objStart = -1;
                    }
                }
            }
        }
        return objects;
    }

    private static String extractJsonString(String jsonObj, String key) {
        String searchKey = "\"" + key + "\"";
        boolean inQuotes = false;
        boolean escaped = false;

        for (int i = 0; i < jsonObj.length(); i++) {
            char c = jsonObj.charAt(i);
            if (escaped) {
                escaped = false;
                continue;
            }
            if (c == '\\' && inQuotes) {
                escaped = true;
                continue;
            }
            if (c == '"') {
                if (!inQuotes) {
                    int endQuote = findClosingQuote(jsonObj, i);
                    if (endQuote > i) {
                        String token = jsonObj.substring(i, endQuote + 1);
                        if (token.equals(searchKey)) {
                            int colonIdx = skipWhitespace(jsonObj, endQuote + 1);
                            if (colonIdx < jsonObj.length() && jsonObj.charAt(colonIdx) == ':') {
                                int valIdx = skipWhitespace(jsonObj, colonIdx + 1);
                                if (valIdx < jsonObj.length()) {
                                    if (jsonObj.charAt(valIdx) == '"') {
                                        int valEnd = findClosingQuote(jsonObj, valIdx);
                                        if (valEnd > valIdx) {
                                            return unescapeJson(jsonObj.substring(valIdx + 1, valEnd));
                                        }
                                    } else if (jsonObj.startsWith("null", valIdx)) {
                                        return null;
                                    }
                                }
                            }
                        }
                        i = endQuote;
                        continue;
                    }
                }
                inQuotes = !inQuotes;
            }
        }
        return null;
    }

    private static int findClosingQuote(String s, int openQuoteIdx) {
        boolean esc = false;
        for (int i = openQuoteIdx + 1; i < s.length(); i++) {
            char c = s.charAt(i);
            if (esc) {
                esc = false;
                continue;
            }
            if (c == '\\') {
                esc = true;
                continue;
            }
            if (c == '"') {
                return i;
            }
        }
        return -1;
    }

    private static int skipWhitespace(String s, int idx) {
        int i = idx;
        while (i < s.length() && Character.isWhitespace(s.charAt(i))) {
            i++;
        }
        return i;
    }

    private static String escapeJson(String raw) {
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                case '\b' -> sb.append("\\b");
                case '\f' -> sb.append("\\f");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }

    private static String unescapeJson(String raw) {
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\\' && i + 1 < raw.length()) {
                char next = raw.charAt(++i);
                switch (next) {
                    case '"' -> sb.append('"');
                    case '\\' -> sb.append('\\');
                    case '/' -> sb.append('/');
                    case 'b' -> sb.append('\b');
                    case 'f' -> sb.append('\f');
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    case 'u' -> {
                        if (i + 4 < raw.length()) {
                            String hex = raw.substring(i + 1, i + 5);
                            try {
                                sb.append((char) Integer.parseInt(hex, 16));
                                i += 4;
                            } catch (NumberFormatException ex) {
                                sb.append("\\u").append(hex);
                                i += 4;
                            }
                        } else {
                            sb.append("\\u");
                        }
                    }
                    default -> sb.append(next);
                }
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public LessonEntity getLesson() {
        return lesson;
    }

    public void setLesson(LessonEntity lesson) {
        this.lesson = lesson;
    }

    public Integer getOrderIndex() {
        return orderIndex;
    }

    public void setOrderIndex(Integer orderIndex) {
        this.orderIndex = orderIndex;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getKeyPointsJson() {
        return keyPointsJson;
    }

    public void setKeyPointsJson(String keyPointsJson) {
        this.keyPointsJson = keyPointsJson;
    }

    public String getFlashcardsJson() {
        return flashcardsJson;
    }

    public void setFlashcardsJson(String flashcardsJson) {
        this.flashcardsJson = flashcardsJson;
    }

    public Double getStartTime() {
        return startTime;
    }

    public void setStartTime(Double startTime) {
        this.startTime = startTime;
    }

    public Double getEndTime() {
        return endTime;
    }

    public void setEndTime(Double endTime) {
        this.endTime = endTime;
    }

    public Integer getWordCount() {
        return wordCount;
    }

    public void setWordCount(Integer wordCount) {
        this.wordCount = wordCount;
    }

    public Integer getEstimatedMinutes() {
        return estimatedMinutes;
    }

    public void setEstimatedMinutes(Integer estimatedMinutes) {
        this.estimatedMinutes = estimatedMinutes;
    }
}