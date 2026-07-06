-- Spring Boot JPA creates tables automatically using spring.jpa.hibernate.ddl-auto=update.
-- Main tables: users, project, task, task_relation, comment, notification, activity_log, rca, rca_section, review.
-- TeamFlow Database Schema
-- Database: MySQL
-- This file can be used as schema.sql or as a migration file like V1__init_schema.sql

CREATE DATABASE IF NOT EXISTS teamflow;
USE teamflow;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    theme VARCHAR(50) DEFAULT 'light',
    role VARCHAR(50) DEFAULT 'member'
);

-- Projects table
CREATE TABLE IF NOT EXISTS project (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    view_preference VARCHAR(50) DEFAULT 'kanban',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE IF NOT EXISTS task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    project_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000),
    status VARCHAR(50) DEFAULT 'todo',
    priority VARCHAR(50) DEFAULT 'medium',
    assignee_id BIGINT,
    due_date DATE,
    parent_task_id BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_task_project
        FOREIGN KEY (project_id) REFERENCES project(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_assignee
        FOREIGN KEY (assignee_id) REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_task_parent
        FOREIGN KEY (parent_task_id) REFERENCES task(id)
        ON DELETE SET NULL
);

-- Task relations table
CREATE TABLE IF NOT EXISTS task_relation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id BIGINT NOT NULL,
    related_task_id BIGINT NOT NULL,
    relation_type VARCHAR(100),

    CONSTRAINT fk_task_relation_task
        FOREIGN KEY (task_id) REFERENCES task(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_relation_related_task
        FOREIGN KEY (related_task_id) REFERENCES task(id)
        ON DELETE CASCADE
);

-- Comments table
CREATE TABLE IF NOT EXISTS comment (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id BIGINT,
    rca_id BIGINT,
    user_id BIGINT NOT NULL,
    body VARCHAR(2000) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comment_task
        FOREIGN KEY (task_id) REFERENCES task(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comment_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(100),
    title VARCHAR(255),
    message VARCHAR(1500),
    read_flag BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
);

-- Activity log table
CREATE TABLE IF NOT EXISTS activity_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    project_id BIGINT,
    user_id BIGINT,
    action VARCHAR(255),
    details VARCHAR(1500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_activity_project
        FOREIGN KEY (project_id) REFERENCES project(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_activity_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE SET NULL
);

-- RCA main table
CREATE TABLE IF NOT EXISTS rca (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    project_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    severity VARCHAR(50) DEFAULT 'medium',
    status VARCHAR(50) DEFAULT 'draft',
    owner_id BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rca_project
        FOREIGN KEY (project_id) REFERENCES project(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_rca_owner
        FOREIGN KEY (owner_id) REFERENCES users(id)
        ON DELETE SET NULL
);

-- RCA sections table
CREATE TABLE IF NOT EXISTS rca_section (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rca_id BIGINT NOT NULL,
    section_type VARCHAR(100),
    content VARCHAR(4000),

    CONSTRAINT fk_rca_section_rca
        FOREIGN KEY (rca_id) REFERENCES rca(id)
        ON DELETE CASCADE
);

-- RCA reviews table
CREATE TABLE IF NOT EXISTS review (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    rca_id BIGINT NOT NULL,
    reviewer_id BIGINT,
    decision VARCHAR(100),
    comment VARCHAR(1000),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_review_rca
        FOREIGN KEY (rca_id) REFERENCES rca(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_user
        FOREIGN KEY (reviewer_id) REFERENCES users(id)
        ON DELETE SET NULL
);

-- Adding RCA foreign key to comments after RCA table creation
ALTER TABLE comment
ADD CONSTRAINT fk_comment_rca
FOREIGN KEY (rca_id) REFERENCES rca(id)
ON DELETE CASCADE;
