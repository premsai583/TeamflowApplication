package com.teamflow.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Attachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long taskId;

    public String fileName;

    public String filePath;

    public String fileType;

    public LocalDateTime uploadedAt = LocalDateTime.now();
}