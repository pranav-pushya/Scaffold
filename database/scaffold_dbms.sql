-- ============================================================================
-- SCAFFOLD: UNIFIED DEVELOPER IDENTITY & GROWTH PLATFORM
-- Subject: Database Management System (24CSE0209)
-- Clean, 3NF/BCNF Normalized MySQL Script 
-- ============================================================================

DROP DATABASE IF EXISTS scaffold_db;
CREATE DATABASE scaffold_db;
USE scaffold_db;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE (Strong Entity)
-- Stores core user identity and UI theme preference.
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    github_username VARCHAR(60) UNIQUE,
    target_role VARCHAR(80) DEFAULT 'Full Stack Developer',
    active_theme ENUM('dark', 'cyber', 'light') DEFAULT 'dark',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. PROJECTS TABLE (Project Tracker Module)
-- 1:N relationship with users (One user can have many projects).
-- ----------------------------------------------------------------------------
CREATE TABLE projects (
    project_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    primary_tech VARCHAR(100) NOT NULL,
    status ENUM('TODO', 'ONGOING', 'DONE') DEFAULT 'TODO',
    github_repo_url VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_project_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
);

-- Index for fast filtering of a user's projects by status (Lab 8: Indexing)
CREATE INDEX idx_projects_user_status ON projects(user_id, status);

-- ----------------------------------------------------------------------------
-- 3. PROJECT AUDIT LOG (Weak/Dependent Entity)
-- Automatically populated by an AFTER UPDATE trigger when project status changes.
-- ----------------------------------------------------------------------------
CREATE TABLE project_audit_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    old_status VARCHAR(20) NOT NULL,
    new_status VARCHAR(20) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_project FOREIGN KEY (project_id)
        REFERENCES projects(project_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 4. USER SKILLS TABLE (Normalized 1NF/3NF Table)
-- Separate table instead of comma-separated skills so every value is atomic (1NF).
-- ----------------------------------------------------------------------------
CREATE TABLE user_skills (
    skill_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    skill_name VARCHAR(60) NOT NULL,
    proficiency ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Intermediate',
    CONSTRAINT fk_skill_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT uq_user_skill UNIQUE (user_id, skill_name)
);

-- ----------------------------------------------------------------------------
-- 5. RESUMES TABLE (ATS Resume Builder Module)
-- ----------------------------------------------------------------------------
CREATE TABLE resumes (
    resume_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    summary TEXT,
    ats_score INT NOT NULL CHECK (ats_score BETWEEN 0 AND 100),
    last_generated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_resume_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 6. INTERVIEW SESSIONS TABLE (Interview Prep Module)
-- ----------------------------------------------------------------------------
CREATE TABLE interview_sessions (
    session_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    topic VARCHAR(100) NOT NULL,
    difficulty ENUM('Easy', 'Medium', 'Hard') DEFAULT 'Medium',
    score INT NOT NULL CHECK (score BETWEEN 0 AND 100),
    session_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_interview_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 7. AI CHAT LOGS TABLE (AI Assistant Module)
-- ----------------------------------------------------------------------------
CREATE TABLE ai_chat_logs (
    chat_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category ENUM('PROJECT_BUILD', 'CAREER_GUIDANCE') NOT NULL,
    prompt_text VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
);

-- ============================================================================
-- PROCEDURAL SQL CONCEPTS (15-Mark Rubric Section)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- A. TRIGGER: Auto-log every Project Status change (AFTER UPDATE)
-- ----------------------------------------------------------------------------
DELIMITER //
CREATE TRIGGER trg_project_status_audit
AFTER UPDATE ON projects
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO project_audit_log (project_id, old_status, new_status)
        VALUES (NEW.project_id, OLD.status, NEW.status);
    END IF;
END //
DELIMITER ;

-- ----------------------------------------------------------------------------
-- B. VIEW: Dashboard Summary (LEFT JOIN + GROUP BY + Aggregate Functions)
-- ----------------------------------------------------------------------------
CREATE VIEW vw_user_dashboard_stats AS
SELECT
    u.user_id,
    u.full_name,
    u.target_role,
    u.active_theme,
    COUNT(DISTINCT p.project_id) AS total_projects,
    SUM(CASE WHEN p.status = 'DONE' THEN 1 ELSE 0 END) AS completed_projects,
    ROUND(COALESCE(AVG(i.score), 0), 2) AS avg_interview_score,
    COALESCE(MAX(r.ats_score), 0) AS best_ats_score
FROM users u
LEFT JOIN projects p ON u.user_id = p.user_id
LEFT JOIN interview_sessions i ON u.user_id = i.user_id
LEFT JOIN resumes r ON u.user_id = r.user_id
GROUP BY u.user_id, u.full_name, u.target_role, u.active_theme;

-- ----------------------------------------------------------------------------
-- C. STORED FUNCTION: Calculate Developer Readiness % (Control Flow + SQL)
-- Formula: 60% weightage to best ATS score + 10 points per completed project (max 100)
-- ----------------------------------------------------------------------------
DELIMITER //
CREATE FUNCTION fn_calculate_readiness(p_user_id INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_ats INT DEFAULT 0;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_readiness DECIMAL(5,2) DEFAULT 0.00;

    SELECT COALESCE(MAX(ats_score), 0) INTO v_ats
    FROM resumes
    WHERE user_id = p_user_id;

    SELECT COUNT(*) INTO v_done
    FROM projects
    WHERE user_id = p_user_id AND status = 'DONE';

    SET v_readiness = LEAST(100.00, (v_ats * 0.60) + (v_done * 10.00));
    RETURN v_readiness;
END //
DELIMITER ;

-- ----------------------------------------------------------------------------
-- D. STORED PROCEDURE + TRANSACTION + EXCEPTION HANDLING
-- Safely inserts an interview session; rolls back on invalid input or SQL error.
-- ----------------------------------------------------------------------------
DELIMITER //
CREATE PROCEDURE sp_add_interview_session(
    IN p_user_id INT,
    IN p_topic VARCHAR(100),
    IN p_difficulty VARCHAR(10),
    IN p_score INT
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Database Error: Invalid user_id, difficulty, or score out of range (0-100).';
    END;

    START TRANSACTION;
        IF p_score < 0 OR p_score > 100 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Validation Error: Interview score must be between 0 and 100.';
        END IF;

        INSERT INTO interview_sessions (user_id, topic, difficulty, score)
        VALUES (p_user_id, p_topic, p_difficulty, p_score);
    COMMIT;
END //
DELIMITER ;

-- ----------------------------------------------------------------------------
-- E. CURSOR PROCEDURE: Row-by-row AI Prompt Summary
-- Iterates over a user's AI chat logs using a Cursor + NOT FOUND handler.
-- ----------------------------------------------------------------------------
DELIMITER //
CREATE PROCEDURE sp_generate_ai_prompt_summary(
    IN p_user_id INT,
    OUT p_summary TEXT
)
BEGIN
    DECLARE v_done INT DEFAULT FALSE;
    DECLARE v_cat VARCHAR(30);
    DECLARE v_prompt VARCHAR(500);

    DECLARE cur_chats CURSOR FOR
        SELECT category, prompt_text
        FROM ai_chat_logs
        WHERE user_id = p_user_id
        ORDER BY created_at DESC;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;

    SET p_summary = '';

    OPEN cur_chats;
    read_loop: LOOP
        FETCH cur_chats INTO v_cat, v_prompt;
        IF v_done THEN
            LEAVE read_loop;
        END IF;
        SET p_summary = CONCAT(p_summary, '[', v_cat, '] ', v_prompt, ' | ');
    END LOOP;
    CLOSE cur_chats;
END //
DELIMITER ;

-- ============================================================================
-- SAMPLE DATA (Team Members: Pranav, Diksha, Tamanna)
-- ============================================================================

INSERT INTO users (full_name, email, github_username, target_role, active_theme) VALUES
('Pranav Pushya', 'pranav@chitkara.edu.in', 'pranav-pushya', 'AI & Cybersecurity Engineer', 'cyber'),
('Tiksha', 'tiksha@chitkara.edu.in', 'tiksha-dev', 'Frontend React Developer', 'dark'),
('Tamanna', 'tamanna@chitkara.edu.in', 'tamanna-ai', 'Software Engineer', 'light');

INSERT INTO projects (user_id, title, primary_tech, status, github_repo_url) VALUES
(1, 'Scaffold Platform', 'React & MySQL', 'ONGOING', 'https://github.com/pranav-pushya/Scaffold'),
(1, 'TrustGrid Zero-Trust Sim', 'Python', 'DONE', 'https://github.com/pranav-pushya/TrustGrid'),
(2, 'Portfolio SPA', 'React', 'DONE', 'https://github.com/tiksha-dev/portfolio'),
(3, 'AI Study Planner', 'React & AI API', 'TODO', 'https://github.com/tamanna-ai/planner');

INSERT INTO user_skills (user_id, skill_name, proficiency) VALUES
(1, 'React', 'Advanced'),
(1, 'MySQL', 'Intermediate'),
(1, 'Python', 'Advanced'),
(2, 'React', 'Advanced'),
(2, 'CSS', 'Advanced'),
(3, 'JavaScript', 'Intermediate');

INSERT INTO resumes (user_id, summary, ats_score) VALUES
(1, '3rd Sem CSE (AI/ML) student building secure full-stack & AI systems.', 86),
(2, 'Frontend developer focused on responsive React UIs.', 81);

CALL sp_add_interview_session(1, 'DBMS Normalization & SQL', 'Medium', 88);
CALL sp_add_interview_session(1, 'React Hooks & State', 'Hard', 82);
CALL sp_add_interview_session(2, 'CSS Grid & Flexbox', 'Easy', 90);

INSERT INTO ai_chat_logs (user_id, category, prompt_text) VALUES
(1, 'PROJECT_BUILD', 'Design 3NF MySQL schema for Scaffold'),
(1, 'CAREER_GUIDANCE', 'Roadmap for AI security internships');

-- Trigger test: changing status from ONGOING -> DONE inserts into project_audit_log
UPDATE projects SET status = 'DONE' WHERE project_id = 1;

-- ============================================================================
-- VERIFICATION QUERIES (For Report Section 4 Screenshots)
-- ============================================================================

-- Use Case 1: Dashboard summary using View + Stored Function
SELECT *, fn_calculate_readiness(user_id) AS readiness_percent
FROM vw_user_dashboard_stats;

-- Use Case 2: Verify AFTER UPDATE Trigger audit trail
SELECT * FROM project_audit_log;

-- Use Case 5: INNER JOIN + GROUP BY + HAVING (Users with average score >= 85)
SELECT u.full_name, COUNT(i.session_id) AS sessions_taken, ROUND(AVG(i.score), 2) AS avg_score
FROM users u
INNER JOIN interview_sessions i ON u.user_id = i.user_id
GROUP BY u.user_id, u.full_name
HAVING AVG(i.score) >= 85;

-- Use Case 6: Nested Subquery (Users whose ATS score is above overall average)
SELECT u.full_name, r.ats_score
FROM users u
INNER JOIN resumes r ON u.user_id = r.user_id
WHERE r.ats_score > (SELECT AVG(ats_score) FROM resumes);

-- Use Case 4: Cursor output for User 1 AI prompt summary
USE scaffold_db;
CALL sp_generate_ai_prompt_summary(1, @summary_out);
SELECT @summary_out AS cursor_generated_summary;

-- Use Case 3 (Figure 5): Stored Procedure + Exception Handling
CALL sp_add_interview_session(1, 'SQL Joins & Subqueries', 'Medium', 92);
SELECT * FROM interview_sessions WHERE user_id = 1;
-- Error handling test (alag se run karke screenshot le sakte ho):
-- CALL sp_add_interview_session(1, 'Invalid Test', 'Medium', 150);

-- Use Case 5 (Figure 7): INNER JOIN + GROUP BY + HAVING
SELECT u.full_name, COUNT(i.session_id) AS sessions_taken, ROUND(AVG(i.score), 2) AS avg_score
FROM users u
INNER JOIN interview_sessions i ON u.user_id = i.user_id
GROUP BY u.user_id, u.full_name
HAVING AVG(i.score) >= 85;
-- Use Case 7 (Figure 9): Composite Index verification (EXPLAIN)
EXPLAIN SELECT project_id, title, primary_tech
FROM projects
WHERE user_id = 1 AND status = 'DONE';
-- Use Case 8 (Figure 10): Normalized User Skill Matrix (1NF)
SELECT u.full_name, s.skill_name, s.proficiency
FROM users u
INNER JOIN user_skills s ON u.user_id = s.user_id
ORDER BY u.full_name, s.skill_name;

SELECT * FROM projects;
SELECT * FROM project_audit_log;