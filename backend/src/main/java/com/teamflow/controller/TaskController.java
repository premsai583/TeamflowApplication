package com.teamflow.controller;

import com.teamflow.model.*;
import com.teamflow.repo.*;
import com.teamflow.service.AuthService;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskRepository tasks;
    private final TaskRelationRepository rels;
    private final CommentRepository comments;
    private final NotificationRepository notes;
    private final AttachmentRepository attachments;
    private final TaskReviewRepository reviews;
    private final AuthService auth;

    public TaskController(
            TaskRepository t,
            TaskRelationRepository r,
            CommentRepository c,
            NotificationRepository n,
            AttachmentRepository at,
            TaskReviewRepository rv,
            AuthService a
    ) {
        tasks = t;
        rels = r;
        comments = c;
        notes = n;
        attachments = at;
        reviews = rv;
        auth = a;
    }

    @GetMapping("/project/{pid}")
    public Map<String, Object> list(
            @PathVariable Long pid,
            @RequestParam Map<String, String> q,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        List<Task> out = q.containsKey("status") && !q.get("status").isBlank()
                ? tasks.findByProjectIdAndStatus(pid, q.get("status"))
                : tasks.findByProjectId(pid);

        return Map.of("tasks", out.stream().map(this::m).toList());
    }

    @PostMapping("/project/{pid}")
    public Map<String, Object> create(
            @PathVariable Long pid,
            @RequestBody Map<String, Object> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        Task t = new Task();
        t.projectId = pid;
        t.title = str(b, "title");
        t.description = str(b, "description");
        t.status = strD(b, "status", "todo");
        t.priority = strD(b, "priority", "medium");

        if (b.get("assigneeId") != null) {
            t.assigneeId = Long.valueOf(b.get("assigneeId").toString());
        }

        Object due = b.get("dueDate") != null ? b.get("dueDate") : b.get("due_date");
        if (due != null && !due.toString().isBlank()) {
            t.dueDate = LocalDate.parse(due.toString());
        }

        tasks.save(t);
        warn(t);

        return Map.of("task", m(t));
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        Task t = tasks.findById(id).orElseThrow();

        return Map.of(
                "task", m(t),
                "relations", rels.findByTaskId(id),
                "comments", comments.findByTaskId(id),
                "attachments", attachments.findByTaskId(id),
                "reviews", reviews.findByTaskId(id)
        );
    }

    @PatchMapping("/{id}")
    public Map<String, Object> update(
            @PathVariable Long id,
            @RequestBody Map<String, Object> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        Task t = tasks.findById(id).orElseThrow();

        if (b.containsKey("title")) t.title = str(b, "title");
        if (b.containsKey("description")) t.description = str(b, "description");
        if (b.containsKey("priority")) t.priority = str(b, "priority");
        if (b.containsKey("status")) t.status = str(b, "status");

        Object due = b.get("dueDate") != null ? b.get("dueDate") : b.get("due_date");
        if (due != null && !due.toString().isBlank()) {
            t.dueDate = LocalDate.parse(due.toString());
        }

        t.updatedAt = LocalDateTime.now();
        tasks.save(t);
        warn(t);

        return Map.of("task", m(t));
    }

    @PostMapping("/{id}/status")
    public Map<String, Object> status(
            @PathVariable Long id,
            @RequestBody Map<String, String> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        Task t = tasks.findById(id).orElseThrow();
        t.status = b.get("status");
        t.updatedAt = LocalDateTime.now();

        tasks.save(t);

        return Map.of("task", m(t));
    }

    @PostMapping("/{id}/review")
    public Map<String, Object> reviewTask(
            @PathVariable Long id,
            @RequestBody Map<String, String> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        User u = auth.current(h);

        Task t = tasks.findById(id).orElseThrow();

        String decision = b.get("decision");
        String comment = b.get("comment");

        if (comment == null || comment.isBlank()) {
            throw new RuntimeException("Review comment is required");
        }

        TaskReview review = new TaskReview();
        review.taskId = id;
        review.reviewerId = u.id;
        review.decision = decision;
        review.comment = comment;
        reviews.save(review);

        if ("approved".equalsIgnoreCase(decision)) {
            t.status = "done";
        } else if ("rejected".equalsIgnoreCase(decision)) {
            t.status = "in_progress";
        }

        t.updatedAt = LocalDateTime.now();
        tasks.save(t);

        Notification n = new Notification();
        n.userId = t.assigneeId != null ? t.assigneeId : 1L;
        n.type = "review";
        n.title = "Task Review";
        n.message = "Task '" + t.title + "' was " + decision;
        notes.save(n);

        return Map.of(
                "task", m(t),
                "review", review,
                "reviews", reviews.findByTaskId(id)
        );
    }

    @PostMapping("/{id}/upload")
    public Map<String, Object> uploadFile(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestHeader(value = "Authorization", required = false) String h
    ) throws IOException {
        auth.current(h);

        tasks.findById(id).orElseThrow();

        File folder = new File("uploads");
        if (!folder.exists()) folder.mkdirs();

        String safeName = file.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]", "_");
        String storedName = System.currentTimeMillis() + "_" + safeName;
        String filePath = "uploads/" + storedName;

        file.transferTo(new File(filePath));

        Attachment a = new Attachment();
        a.taskId = id;
        a.fileName = file.getOriginalFilename();
        a.filePath = filePath;
        a.fileType = file.getContentType();

        attachments.save(a);

        return Map.of("attachment", a);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deleteTask(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        Task t = tasks.findById(id).orElseThrow();

        comments.deleteAll(comments.findByTaskId(id));
        rels.deleteAll(rels.findByTaskId(id));
        attachments.deleteAll(attachments.findByTaskId(id));
        reviews.deleteAll(reviews.findByTaskId(id));

        tasks.delete(t);

        return Map.of("message", "Task deleted successfully");
    }

    @PostMapping("/{id}/relations")
    public Map<String, Object> relation(
            @PathVariable Long id,
            @RequestBody Map<String, Object> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        TaskRelation r = new TaskRelation();
        r.taskId = id;
        r.relatedTaskId = Long.valueOf(b.get("relatedTaskId").toString());
        r.relationType = strD(b, "relationType", "blocks");

        rels.save(r);

        return Map.of("relation", r);
    }

    @PostMapping("/{id}/comments")
    public Map<String, Object> comment(
            @PathVariable Long id,
            @RequestBody Map<String, String> b,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        User u = auth.current(h);

        Comment c = new Comment();
        c.taskId = id;
        c.userId = u.id;
        c.body = b.get("body");

        comments.save(c);

        return Map.of("comment", c);
    }

    private Map<String, Object> m(Task t) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", t.id);
        x.put("projectId", t.projectId);
        x.put("project_id", t.projectId);
        x.put("title", t.title);
        x.put("description", t.description);
        x.put("status", t.status);
        x.put("priority", t.priority);
        x.put("assigneeId", t.assigneeId);
        x.put("assignee_id", t.assigneeId);
        x.put("dueDate", t.dueDate == null ? null : t.dueDate.toString());
        x.put("due_date", t.dueDate == null ? null : t.dueDate.toString());
        return x;
    }

    private void warn(Task t) {
        Notification n = new Notification();
        n.userId = t.assigneeId != null ? t.assigneeId : 1L;
        n.type = "overload";
        n.title = "Overload warning";
        n.message = "You have many active tasks";
        notes.save(n);
    }

    private String str(Map<String, Object> b, String k) {
        Object v = b.get(k);
        return v == null ? null : v.toString();
    }

    private String strD(Map<String, Object> b, String k, String d) {
        String s = str(b, k);
        return s == null || s.isBlank() ? d : s;
    }
}