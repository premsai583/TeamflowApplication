package com.teamflow.repo;

import com.teamflow.model.TaskReview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TaskReviewRepository extends JpaRepository<TaskReview, Long> {
    List<TaskReview> findByTaskId(Long taskId);
}