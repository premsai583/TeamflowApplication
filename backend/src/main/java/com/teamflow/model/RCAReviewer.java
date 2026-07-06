package com.teamflow.model;

import jakarta.persistence.*;

@Entity
public class RCAReviewer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long rcaId;

    public Long reviewerId;
}