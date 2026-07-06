package com.teamflow.controller;

import com.teamflow.model.Task;
import com.teamflow.repo.TaskRepository;
import com.teamflow.service.AuthService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final TaskRepository tasks;
    private final AuthService auth;

    public ReportController(TaskRepository tasks, AuthService auth) {
        this.tasks = tasks;
        this.auth = auth;
    }

    @GetMapping("/project/{projectId}")
    public Map<String, Object> report(
            @PathVariable Long projectId,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        List<Task> list = tasks.findByProjectId(projectId);

        long total = list.size();
        long completed = list.stream().filter(t -> "done".equalsIgnoreCase(t.status)).count();
        long pending = total - completed;

        long overdue = list.stream()
                .filter(t -> t.dueDate != null)
                .filter(t -> t.dueDate.isBefore(LocalDate.now()))
                .filter(t -> !"done".equalsIgnoreCase(t.status))
                .count();

        long low = list.stream().filter(t -> "low".equalsIgnoreCase(t.priority)).count();
        long medium = list.stream().filter(t -> "medium".equalsIgnoreCase(t.priority)).count();
        long high = list.stream().filter(t -> "high".equalsIgnoreCase(t.priority)).count();
        long urgent = list.stream().filter(t -> "urgent".equalsIgnoreCase(t.priority)).count();

        double completionRate = total == 0 ? 0 : (completed * 100.0) / total;

        return Map.of(
                "totalTasks", total,
                "completedTasks", completed,
                "pendingTasks", pending,
                "overdueTasks", overdue,
                "completionRate", Math.round(completionRate * 100.0) / 100.0,
                "priority", Map.of(
                        "low", low,
                        "medium", medium,
                        "high", high,
                        "urgent", urgent
                )
        );
    }
}