package com.teamflow.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notification")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "user_id")
    public Long userId;

    public String type;

    public String title;

    @Column(length = 1500)
    public String message;

    @Column(name = "read_flag")
    public boolean readFlag = false;

    @Column(name = "created_at")
    public LocalDateTime createdAt = LocalDateTime.now();
}