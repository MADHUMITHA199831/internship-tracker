DROP DATABASE IF EXISTS internship_tracker;
CREATE DATABASE internship_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE internship_tracker;
SET FOREIGN_KEY_CHECKS = 0;
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin','faculty','student') NOT NULL,
    phone VARCHAR(20),
    photo VARCHAR(255) DEFAULT NULL,
    is_active TINYINT(1) DEFAULT 1,
    otp VARCHAR(10) DEFAULT NULL,
    otp_expires_at DATETIME DEFAULT NULL,
    reset_token VARCHAR(255) DEFAULT NULL,
    last_login DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB;
CREATE TABLE faculty (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    department_id INT NOT NULL,
    designation VARCHAR(100) DEFAULT 'Assistant Professor',
    max_students INT DEFAULT 10,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_faculty_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_faculty_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    INDEX idx_faculty_dept (department_id)
) ENGINE=InnoDB;
CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    roll_no VARCHAR(50) NOT NULL UNIQUE,
    department_id INT NOT NULL,
    year_of_study TINYINT DEFAULT 3,
    cgpa DECIMAL(4,2) DEFAULT NULL,
    skills TEXT DEFAULT NULL COMMENT 'comma separated skill list',
    resume VARCHAR(255) DEFAULT NULL,
    faculty_guide_id INT DEFAULT NULL,
    placement_status ENUM('not_started','applied','ongoing','completed','rejected') DEFAULT 'not_started',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_students_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_students_faculty FOREIGN KEY (faculty_guide_id) REFERENCES faculty(id) ON DELETE SET NULL,
    INDEX idx_students_dept (department_id),
    INDEX idx_students_faculty (faculty_guide_id),
    INDEX idx_students_status (placement_status)
) ENGINE=InnoDB;

CREATE TABLE companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    hr_name VARCHAR(150) DEFAULT NULL,
    hr_email VARCHAR(150) DEFAULT NULL,
    hr_phone VARCHAR(20) DEFAULT NULL,
    location VARCHAR(200) DEFAULT NULL,
    website VARCHAR(255) DEFAULT NULL,
    industry VARCHAR(150) DEFAULT NULL,
    status ENUM('active','inactive','blacklisted') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_companies_name (name)
) ENGINE=InnoDB;

CREATE TABLE internship_drives (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    required_skills TEXT COMMENT 'comma separated',
    package_amount DECIMAL(12,2) DEFAULT NULL,
    duration_weeks INT DEFAULT 8,
    mode ENUM('online','offline','hybrid') DEFAULT 'offline',
    openings INT DEFAULT 1,
    eligible_department_id INT DEFAULT NULL,
    min_cgpa DECIMAL(4,2) DEFAULT 0.0,
    application_deadline DATE DEFAULT NULL,
    start_date DATE DEFAULT NULL,
    status ENUM('open','closed','cancelled') DEFAULT 'open',
    created_by INT NOT NULL COMMENT 'admin user id',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_drive_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_drive_dept FOREIGN KEY (eligible_department_id) REFERENCES departments(id) ON DELETE SET NULL,
    CONSTRAINT fk_drive_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_drive_status (status),
    INDEX idx_drive_company (company_id)
) ENGINE=InnoDB;
CREATE TABLE internships (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    drive_id INT DEFAULT NULL,
    company_id INT NOT NULL,
    role_title VARCHAR(200) NOT NULL,
    start_date DATE DEFAULT NULL,
    end_date DATE DEFAULT NULL,
    package_amount DECIMAL(12,2) DEFAULT NULL,
    mode ENUM('online','offline','hybrid') DEFAULT 'offline',
    status ENUM('pending','approved','rejected','ongoing','completed') DEFAULT 'pending',
    offer_letter VARCHAR(255) DEFAULT NULL,
    completion_certificate VARCHAR(255) DEFAULT NULL,
    approved_by INT DEFAULT NULL COMMENT 'faculty or admin user id',
    approved_at DATETIME DEFAULT NULL,
    rejection_reason VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_internship_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_internship_drive FOREIGN KEY (drive_id) REFERENCES internship_drives(id) ON DELETE SET NULL,
    CONSTRAINT fk_internship_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
    CONSTRAINT fk_internship_approver FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_internship_status (status),
    INDEX idx_internship_student (student_id)
) ENGINE=InnoDB;

CREATE TABLE daily_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL,
    log_date DATE NOT NULL,
    work_description TEXT NOT NULL,
    hours_spent DECIMAL(4,2) DEFAULT 8.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_log_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    UNIQUE KEY uniq_internship_date (internship_id, log_date),
    INDEX idx_log_date (log_date)
) ENGINE=InnoDB;

CREATE TABLE weekly_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL,
    week_number INT NOT NULL,
    summary TEXT NOT NULL,
    file_path VARCHAR(255) DEFAULT NULL,
    status ENUM('submitted','reviewed','approved','rejected') DEFAULT 'submitted',
    faculty_remarks VARCHAR(1000) DEFAULT NULL,
    reviewed_by INT DEFAULT NULL,
    reviewed_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_weekly_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    CONSTRAINT fk_weekly_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uniq_internship_week (internship_id, week_number)
) ENGINE=InnoDB;

CREATE TABLE final_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    file_path VARCHAR(255) DEFAULT NULL,
    status ENUM('submitted','reviewed','approved','rejected') DEFAULT 'submitted',
    faculty_remarks VARCHAR(1000) DEFAULT NULL,
    marks DECIMAL(5,2) DEFAULT NULL,
    reviewed_by INT DEFAULT NULL,
    reviewed_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_final_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    CONSTRAINT fk_final_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('present','absent','leave') DEFAULT 'present',
    marked_by INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_attendance_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_marker FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uniq_internship_att_date (internship_id, attendance_date)
) ENGINE=InnoDB;

CREATE TABLE evaluations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    internship_id INT NOT NULL,
    faculty_id INT NOT NULL,
    punctuality_marks DECIMAL(5,2) DEFAULT 0,
    technical_marks DECIMAL(5,2) DEFAULT 0,
    communication_marks DECIMAL(5,2) DEFAULT 0,
    report_marks DECIMAL(5,2) DEFAULT 0,
    total_marks DECIMAL(5,2) DEFAULT 0,
    remarks VARCHAR(1000) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_eval_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    CONSTRAINT fk_eval_faculty FOREIGN KEY (faculty_id) REFERENCES faculty(id) ON DELETE CASCADE,
    UNIQUE KEY uniq_internship_eval (internship_id)
) ENGINE=InnoDB;
CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_msg_participants (sender_id, receiver_id)
) ENGINE=InnoDB;

CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    type ENUM('info','success','warning','error') DEFAULT 'info',
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id, is_read)
) ENGINE=InnoDB;

CREATE TABLE announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    target_role ENUM('all','admin','faculty','student') DEFAULT 'all',
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_announcement_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    doc_type ENUM('resume','photo','offer_letter','completion_certificate','weekly_report','final_report') NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_doc_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    INDEX idx_doc_type (doc_type)
) ENGINE=InnoDB;
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    action VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100) DEFAULT NULL,
    entity_id INT DEFAULT NULL,
    details TEXT DEFAULT NULL,
    ip_address VARCHAR(64) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_action (action)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO departments (name, code) VALUES
('Computer Science Engineering', 'CSE'),
('Information Technology', 'IT'),
('Electronics & Communication', 'ECE'),
('Mechanical Engineering', 'MECH'),
('Civil Engineering', 'CIVIL');
CREATE OR REPLACE VIEW v_internship_summary AS
SELECT
    i.id,
    s.roll_no,
    u.name AS student_name,
    d.name AS department,
    c.name AS company_name,
    i.role_title,
    i.status,
    i.package_amount,
    i.start_date,
    i.end_date
FROM internships i
JOIN students s ON i.student_id = s.id
JOIN users u ON s.user_id = u.id
JOIN departments d ON s.department_id = d.id
JOIN companies c ON i.company_id = c.id;