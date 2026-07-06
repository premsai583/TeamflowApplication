package com.teamflow.repo;

import com.teamflow.model.RCAReviewer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RCAReviewerRepository extends JpaRepository<RCAReviewer, Long> {
    List<RCAReviewer> findByRcaId(Long rcaId);
}