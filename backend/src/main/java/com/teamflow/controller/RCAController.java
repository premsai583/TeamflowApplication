package com.teamflow.controller;

import com.teamflow.model.*;
import com.teamflow.repo.*;
import com.teamflow.service.AuthService;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/rca")
public class RCAController {

    private final RCARepository rcas;
    private final RCASectionRepository sections;
    private final ReviewRepository reviews;
    private final RCAReviewerRepository rcaReviewers;
    private final UserRepository users;
    private final AuthService auth;

    public RCAController(
            RCARepository rcas,
            RCASectionRepository sections,
            ReviewRepository reviews,
            RCAReviewerRepository rcaReviewers,
            UserRepository users,
            AuthService auth
    ) {
        this.rcas = rcas;
        this.sections = sections;
        this.reviews = reviews;
        this.rcaReviewers = rcaReviewers;
        this.users = users;
        this.auth = auth;
    }

    @GetMapping("/reviewers")
    public Map<String, Object> reviewers(
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);
        return Map.of("users", users.findAll());
    }

    @GetMapping("/project/{projectId}")
    public Map<String, Object> list(
            @PathVariable Long projectId,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);
        return Map.of("rcas", rcas.findByProjectId(projectId));
    }

    @PostMapping("/project/{projectId}")
    public Map<String, Object> create(
            @PathVariable Long projectId,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        User currentUser = auth.current(h);

        RCA rca = new RCA();
        rca.projectId = projectId;
        rca.ownerId = currentUser.id;
        rca.title = String.valueOf(body.get("title"));
        rca.severity = body.get("severity") == null ? "medium" : String.valueOf(body.get("severity"));
        rca.status = "draft";

        rcas.save(rca);

        createDefaultSections(rca.id);
        saveReviewers(rca.id, body.get("reviewerIds"));

        return Map.of("rca", rca);
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        RCA rca = rcas.findById(id).orElseThrow();

        return Map.of(
                "rca", rca,
                "sections", sections.findByRcaId(id),
                "reviews", reviews.findByRcaId(id),
                "reviewers", getReviewerUsers(id)
        );
    }

    @PutMapping("/{id}/sections/{type}")
    public Map<String, Object> updateSection(
            @PathVariable Long id,
            @PathVariable String type,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        RCASection section = sections.findByRcaIdAndSectionType(id, type).orElse(new RCASection());

        section.rcaId = id;
        section.sectionType = type;
        section.content = body.getOrDefault("content", "");

        sections.save(section);

        RCA rca = rcas.findById(id).orElseThrow();

        return Map.of(
                "rca", rca,
                "sections", sections.findByRcaId(id),
                "reviews", reviews.findByRcaId(id),
                "reviewers", getReviewerUsers(id)
        );
    }

    @PostMapping("/{id}/submit")
    public Map<String, Object> submit(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        auth.current(h);

        RCA rca = rcas.findById(id).orElseThrow();
        rca.status = "in_review";
        rcas.save(rca);

        return Map.of(
                "rca", rca,
                "sections", sections.findByRcaId(id),
                "reviews", reviews.findByRcaId(id),
                "reviewers", getReviewerUsers(id)
        );
    }

    @PostMapping("/{id}/reviews")
    public Map<String, Object> review(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String h
    ) {
        User user = auth.current(h);

        String comment = body.get("comment");

        if (comment == null || comment.isBlank()) {
            throw new RuntimeException("Review comment is mandatory");
        }

        Review review = new Review();
        review.rcaId = id;
        review.reviewerId = user.id;
        review.decision = body.get("decision");
        review.comment = comment;

        reviews.save(review);

        RCA rca = rcas.findById(id).orElseThrow();

        if ("approved".equalsIgnoreCase(review.decision)) {
            rca.status = "approved";
        } else {
            rca.status = "changes_requested";
        }

        rcas.save(rca);

        return Map.of(
                "review", review,
                "rca", rca,
                "sections", sections.findByRcaId(id),
                "reviews", reviews.findByRcaId(id),
                "reviewers", getReviewerUsers(id)
        );
    }

    private void createDefaultSections(Long rcaId) {
        String[] sectionTypes = {
                "timeline",
                "contributing_factors",
                "corrective_actions",
                "preventive_measures"
        };

        for (String type : sectionTypes) {
            RCASection section = new RCASection();
            section.rcaId = rcaId;
            section.sectionType = type;
            section.content = "";
            sections.save(section);
        }
    }

    private void saveReviewers(Long rcaId, Object reviewerIdsObject) {
        if (!(reviewerIdsObject instanceof List<?> reviewerIds)) {
            return;
        }

        for (Object reviewerId : reviewerIds) {
            RCAReviewer reviewer = new RCAReviewer();
            reviewer.rcaId = rcaId;
            reviewer.reviewerId = Long.valueOf(reviewerId.toString());
            rcaReviewers.save(reviewer);
        }
    }

    private List<Map<String, Object>> getReviewerUsers(Long rcaId) {
        List<RCAReviewer> assignedReviewers = rcaReviewers.findByRcaId(rcaId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (RCAReviewer assigned : assignedReviewers) {
            users.findById(assigned.reviewerId).ifPresent(user -> {
                Map<String, Object> map = new LinkedHashMap<>();
                map.put("id", user.id);
                map.put("name", user.name);
                map.put("email", user.email);
                result.add(map);
            });
        }

        return result;
    }
}