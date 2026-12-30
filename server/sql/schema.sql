-- BriefReady Relational Database Schema (MySQL 8+)
-- Safe to run repeatedly (CREATE TABLE IF NOT EXISTS)

-- Run in the target schema selected by src/init-db.js.
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40) NULL,
  role ENUM('customer', 'developer') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_code VARCHAR(32) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  project_name VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'auto',
  supporting_info TEXT NULL,
  original_request LONGTEXT NOT NULL,
  current_status ENUM(
    'submitted',
    'analysed',
    'clarifying',
    'ready_for_confirmation',
    'confirmed',
    'srs_generated',
    'srs_outdated'
  ) NOT NULL DEFAULT 'submitted',
  analysis_engine VARCHAR(120) NULL,
  potential_contradictions JSON NULL,
  unsupported_assumptions JSON NULL,
  risks JSON NULL,
  unused_sentences JSON NULL,
  completeness_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  customer_confirmed_all TINYINT(1) NOT NULL DEFAULT 0,
  customer_confirmed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_projects_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_projects_customer (customer_id),
  INDEX idx_projects_status (current_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requirements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  requirement_code VARCHAR(32) NOT NULL,
  slot VARCHAR(64) NOT NULL DEFAULT 'features',
  requirement_type ENUM('functional', 'non_functional', 'constraint', 'general') NOT NULL DEFAULT 'general',
  requirement_description TEXT NOT NULL,
  classification ENUM('confirmed', 'unclear', 'missing', 'excluded', 'not_applicable') NOT NULL DEFAULT 'unclear',
  original_evidence TEXT NULL,
  quote_verified TINYINT(1) NOT NULL DEFAULT 0,
  reason TEXT NULL,
  suggested_choices TEXT NULL,
  source_origin ENUM('request', 'reply', 'request_and_reply', 'decision_list', 'manual') NOT NULL DEFAULT 'request',
  priority ENUM('Must', 'Should', 'Could', 'Wont') NOT NULL DEFAULT 'Must',
  is_important TINYINT(1) NOT NULL DEFAULT 1,
  confirmation_status ENUM('pending', 'customer_confirmed', 'needs_changes', 'rejected') NOT NULL DEFAULT 'pending',
  flags JSON NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requirements_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  UNIQUE KEY uq_project_req_code (project_id, requirement_code),
  INDEX idx_requirements_classification (project_id, classification)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clarification_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  requirement_id INT UNSIGNED NULL,
  question_text TEXT NOT NULL,
  settles_label VARCHAR(120) NULL,
  priority SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  is_important TINYINT(1) NOT NULL DEFAULT 1,
  sent_to_customer TINYINT(1) NOT NULL DEFAULT 1,
  question_status ENUM('open', 'answered', 'resolved', 'dismissed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_questions_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_questions_requirement FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE SET NULL,
  INDEX idx_questions_project_status (project_id, question_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clarification_responses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  response_text TEXT NOT NULL,
  reviewed_by_developer TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_responses_question FOREIGN KEY (question_id) REFERENCES clarification_questions(id) ON DELETE CASCADE,
  CONSTRAINT fk_responses_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_responses_question (question_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS deliverables (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  requirement_id INT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  definition_of_done TEXT NULL,
  agreement_status ENUM('needs_agreement', 'agreed') NOT NULL DEFAULT 'needs_agreement',
  status ENUM('pending', 'in_progress', 'completed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_deliverables_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_deliverables_requirement FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_briefs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  content LONGTEXT NOT NULL,
  summary TEXT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_briefs_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_briefs_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_briefs_project_version (project_id, version)
) ENGINE=InnoDB;

-- SRS documents: Functional Requirements, Non-Functional Requirements & dynamic UML diagrams
CREATE TABLE IF NOT EXISTS srs_documents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  functional_requirements JSON NOT NULL,
  non_functional_requirements JSON NOT NULL,
  uml_diagrams JSON NULL,
  approval_status ENUM('draft', 'approved', 'outdated') NOT NULL DEFAULT 'approved',
  generated_by INT UNSIGNED NULL,
  generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_srs_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_srs_user FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uq_srs_project_version (project_id, version)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_change_history (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  changed_by INT UNSIGNED NULL,
  change_type VARCHAR(60) NOT NULL DEFAULT 'requirement_update',
  change_description VARCHAR(255) NOT NULL,
  impact_note VARCHAR(255) NULL,
  previous_value TEXT NULL,
  new_value TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_history_project (project_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  details TEXT NULL,
  image_path_or_url VARCHAR(500) NULL,
  project_url VARCHAR(500) NULL,
  technology_stack VARCHAR(255) NULL,
  is_sample_demo TINYINT(1) NOT NULL DEFAULT 1,
  visibility ENUM('public', 'hidden') NOT NULL DEFAULT 'public',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'read', 'replied') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
