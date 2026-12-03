package com.csit321G6.tripleD.step.controller;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.csit321G6.tripleD.step.entity.SegmentEntity;
import com.csit321G6.tripleD.step.service.SegmentService;
import com.csit321G6.tripleD.step.service.SegmentService.FileChunkPreviewResponse;
import com.csit321G6.tripleD.step.service.SegmentService.SegmentDraftDto;
import com.csit321G6.tripleD.step.service.SegmentService.SegmentPreviewDto;

@RestController
@RequestMapping("/segment/api")
@CrossOrigin(origins = "*")
public class SegmentController {

    @Autowired
    SegmentService sserv;

    public record ChunkLessonRequest(String text, Integer wordsPerChunk) {}

    public record SaveReviewedSegmentsRequest(
            List<SegmentDraftDto> segments,
            String fullText,
            Boolean publish
    ) {}

    @PostMapping("/previewTextChunks")
    public List<SegmentPreviewDto> previewTextChunks(@RequestBody ChunkLessonRequest request) {
        String text = request != null ? request.text() : null;
        Integer wordsPerChunk = request != null ? request.wordsPerChunk() : null;
        return sserv.previewChunksFromText(text, wordsPerChunk);
    }

    @PostMapping(value = "/uploadAndPreview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FileChunkPreviewResponse uploadAndPreview(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "transcript", required = false) String transcript,
            @RequestParam(value = "wordsPerChunk", required = false) Integer wordsPerChunk
    ) {
        return sserv.extractAndPreviewFile(file, transcript, wordsPerChunk);
    }

    @GetMapping(value = "/lesson/{lessonId}/captions.vtt", produces = "text/vtt;charset=UTF-8")
    public ResponseEntity<String> getLessonCaptionsVtt(@PathVariable String lessonId) {
        String vtt = sserv.buildLessonWebVtt(lessonId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "text/vtt; charset=UTF-8")
                .body(vtt);
    }

    @GetMapping("/videos/{fileName:.+}")
    public ResponseEntity<Resource> serveUploadedVideo(@PathVariable String fileName) {
        Path uploadRoot = Paths.get("uploads", "videos").toAbsolutePath().normalize();
        Path filePath = uploadRoot.resolve(fileName).normalize();
        if (!filePath.startsWith(uploadRoot) || !Files.exists(filePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video file not found");
        }
        Resource resource = new FileSystemResource(filePath);
        MediaType mediaType = MediaTypeFactory.getMediaType(resource)
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(mediaType)
                .body(resource);
    }

    @PostMapping("/saveReviewedSegments/{lessonId}")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SegmentEntity> saveReviewedSegments(
            @PathVariable String lessonId,
            @RequestBody SaveReviewedSegmentsRequest request
    ) {
        List<SegmentDraftDto> segments = request != null ? request.segments() : List.of();
        String fullText = request != null ? request.fullText() : null;
        boolean publish = request == null || request.publish() == null || request.publish();
        return sserv.saveReviewedSegments(lessonId, segments, fullText, publish);
    }

    @PostMapping("/chunkLesson/{lessonId}")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SegmentEntity> chunkLesson(
            @PathVariable String lessonId,
            @RequestBody ChunkLessonRequest request
    ) {
        String text = request != null ? request.text() : null;
        Integer wordsPerChunk = request != null ? request.wordsPerChunk() : null;
        return sserv.chunkLessonText(lessonId, text, wordsPerChunk);
    }

    @PostMapping("/postNewSegment/{lessonId}")
    public SegmentEntity postSegment(@PathVariable String lessonId, @RequestBody SegmentEntity segment) {
        return sserv.createSegment(lessonId, segment);
    }

    @GetMapping("/getSegmentsByLesson/{lessonId}")
    public List<SegmentEntity> getSegmentsByLesson(@PathVariable String lessonId) {
        return sserv.getSegmentsByLesson(lessonId);
    }

    @GetMapping("/getAllSegments")
    public List<SegmentEntity> getAllSegments() {
        return sserv.getAllSegments();
    }

    @GetMapping("/getSegment/{id}")
    public SegmentEntity getSegment(@PathVariable String id) {
        return sserv.getSegmentById(id);
    }

    @PutMapping("/putSegment")
    public SegmentEntity putSegment(@RequestParam String id, @RequestBody SegmentEntity newSegmentDetails) {
        return sserv.updateSegment(id, newSegmentDetails);
    }

    @DeleteMapping("/deleteSegment/{id}")
    public String deleteSegment(@PathVariable String id) {
        return sserv.deleteSegment(id);
    }
}