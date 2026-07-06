package com.teamflow.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class TaskReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long taskId;

    public Long reviewerId;

    public String decision;

    @Column(length = 1000)
    public String comment;

    public LocalDateTime createdAt = LocalDateTime.now();
}