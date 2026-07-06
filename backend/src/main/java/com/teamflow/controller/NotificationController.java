package com.teamflow.controller;

import com.teamflow.model.Notification;
import com.teamflow.repo.NotificationRepository;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notes;

    public NotificationController(NotificationRepository notes) {
        this.notes = notes;
    }

    @GetMapping
    public Map<String, Object> list() {
        List<Map<String, Object>> list = notes.findAll()
                .stream()
                .map(this::m)
                .toList();

        return Map.of("notifications", list);
    }

    @PostMapping("/{id}/read")
    public Map<String, Object> read(@PathVariable Long id) {
        Notification n = notes.findById(id).orElseThrow();
        n.readFlag = true;
        notes.save(n);

        return Map.of("notification", m(n));
    }

    private Map<String, Object> m(Notification n) {
        Map<String, Object> x = new LinkedHashMap<>();

        x.put("id", n.id);
        x.put("title", n.title == null ? "Notification" : n.title);
        x.put("message", n.message == null ? "" : n.message);
        x.put("type", n.type == null ? "info" : n.type);
        x.put("read", n.readFlag);
        x.put("channel", "in_app");
        x.put("status", "delivered");
        x.put("created_at", n.createdAt == null ? "" : n.createdAt.toString());

        return x;
    }
}