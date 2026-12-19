-- Campus Complaint & Maintenance Management System — database export
-- Generated: 2026-12-15T05:53:05.747Z
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  reg_no        TEXT,
  department    TEXT,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('student', 'admin')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);
INSERT INTO users (id, name, email, reg_no, department, password_hash, role, created_at) VALUES (1, 'Facilities Administrator', 'admin@cuisahiwal.edu.pk', 'ADMIN-01', 'Estate & Maintenance Office', '4e08a4b175c728c9feabba755d8bb5ea:87d50c7a2ef97a5ff9e28c08312f29f66b1a42ae4a636bba32d1c8240d44c1ad04855a0d8ed3119e82c16ee2054a95af18efdc7c4dc3f084db3e2f212fcf8ea0', 'admin', '2026-12-15 10:53:01');
INSERT INTO users (id, name, email, reg_no, department, password_hash, role, created_at) VALUES (2, 'Ali Raza', 'student@cuisahiwal.edu.pk', 'FA23-BSE-001', 'Software Engineering', 'fab495dcfa5f7f99f3b361369daf3da8:48e419074314e8179ccad6097cb8c376c8b2f59c0403b96e62cac162100799a30d4153494448fc32ccc70ddc1da4341724ed016ad443ef5e931a4e1ce5551b8f', 'student', '2026-12-15 10:53:01');
INSERT INTO users (id, name, email, reg_no, department, password_hash, role, created_at) VALUES (3, 'Ayesha Khan', 'ayesha@cuisahiwal.edu.pk', 'FA23-BSE-045', 'Software Engineering', '9f2b20fa96be069ffa9c320e70c60283:95398f436563d7ea1983e6f63f0abe32189c09b879cc57c25aced7aa7dda2d084378aaf83dc2f44d29029f8272b8eb14af120df808b48f4afc6252a269dcd249', 'student', '2026-12-15 10:53:01');
INSERT INTO users (id, name, email, reg_no, department, password_hash, role, created_at) VALUES (4, 'Hamza Iqbal', 'hamza@cuisahiwal.edu.pk', 'FA23-BCS-112', 'Computer Science', 'edf06f7a54e95b0edbb0cadabef028ed:c0a3b9cbf057deb153d308cd1abe741e29b5ce25435f0e1c71e04362f37d455d8e12fd6bd1c60bdc904bc889de2839cd2061cac36c04aaca4650a856136903f1', 'student', '2026-12-15 10:53:01');

DROP TABLE IF EXISTS categories;
CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  icon        TEXT
);
INSERT INTO categories (id, name, description, icon) VALUES (1, 'Classroom', 'Projectors, boards, lighting, fans and AC in classrooms', 'book');
INSERT INTO categories (id, name, description, icon) VALUES (2, 'Laboratory', 'Computers, lab equipment and software in labs', 'cpu');
INSERT INTO categories (id, name, description, icon) VALUES (3, 'Furniture', 'Broken chairs, desks, benches and cupboards', 'box');
INSERT INTO categories (id, name, description, icon) VALUES (4, 'Electricity', 'Power outages, faulty sockets, switches and wiring', 'zap');
INSERT INTO categories (id, name, description, icon) VALUES (5, 'Internet', 'Wi-Fi coverage, LAN ports and slow connectivity', 'wifi');
INSERT INTO categories (id, name, description, icon) VALUES (6, 'Other', 'Any other campus facility issue', 'alert');

DROP TABLE IF EXISTS complaints;
CREATE TABLE complaints (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_no      TEXT    UNIQUE,
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  title       TEXT    NOT NULL,
  description TEXT    NOT NULL,
  location    TEXT    NOT NULL,
  priority    TEXT    NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  status      TEXT    NOT NULL DEFAULT 'Pending'
                      CHECK (status IN ('Pending', 'In Progress', 'Resolved', 'Rejected')),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  resolved_at TEXT
);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (1, 'CMP-0001', 2, 5, 'Wi-Fi not working in Block B', 'The Wi-Fi network has been unavailable in Block B since the morning. Students cannot access the LMS during class.', 'Academic Block B, 1st floor', 'High', 'Resolved', '2026-12-02 09:31:00', '2026-12-03 15:24:00', '2026-12-03 15:24:00');
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (2, 'CMP-0002', 3, 1, 'Projector flickering in Room C-12', 'The projector screen keeps flickering and turns off after 10 minutes, which interrupts lectures.', 'Room C-12', 'Medium', 'Resolved', '2026-12-03 09:24:00', '2026-12-05 15:10:00', '2026-12-05 15:10:00');
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (3, 'CMP-0003', 4, 4, 'Sockets not working in Lab 3', 'Half of the power sockets in Lab 3 are dead. Students cannot charge laptops during lab sessions.', 'Computer Lab 3', 'High', 'Resolved', '2026-12-05 09:10:00', '2026-12-06 15:03:00', '2026-12-06 15:03:00');
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (4, 'CMP-0004', 2, 3, 'Broken chairs in Room A-05', 'Around six chairs in Room A-05 have broken arms and loose legs. It is unsafe to sit on them.', 'Room A-05', 'Medium', 'In Progress', '2026-12-06 09:03:00', '2026-12-06 13:03:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (5, 'CMP-0005', 3, 2, 'Outdated software in Networking Lab', 'Packet Tracer version installed on lab PCs is outdated and cannot open the assignment files.', 'Networking Lab', 'Low', 'Resolved', '2026-12-07 09:56:00', '2026-12-10 15:35:00', '2026-12-10 15:35:00');
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (6, 'CMP-0006', 4, 5, 'LAN ports dead in Library', 'LAN ports on the second floor of the library are not providing any connection.', 'Central Library, 2nd floor', 'Medium', 'In Progress', '2026-12-09 09:42:00', '2026-12-09 13:42:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (7, 'CMP-0007', 2, 1, 'AC leaking water in Room B-08', 'The air conditioner drips water onto the front desks. The floor becomes slippery.', 'Room B-08', 'High', 'Pending', '2026-12-10 09:35:00', '2026-12-10 09:35:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (8, 'CMP-0008', 3, 6, 'Water cooler not cooling', 'The water cooler near the cafeteria is supplying warm water.', 'Near Cafeteria', 'Low', 'Rejected', '2026-12-11 09:28:00', '2026-12-12 15:21:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (9, 'CMP-0009', 4, 4, 'Corridor lights off in Block A', 'Corridor lights on the ground floor of Block A are not working, it is dark after 5 PM.', 'Academic Block A, ground floor', 'Medium', 'Pending', '2026-12-12 09:21:00', '2026-12-12 09:21:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (10, 'CMP-0010', 2, 2, 'Two PCs not booting in Lab 1', 'PC-14 and PC-17 in Lab 1 show a blank screen and do not boot.', 'Computer Lab 1', 'Medium', 'Pending', '2026-12-13 09:14:00', '2026-12-13 09:14:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (11, 'CMP-0011', 3, 3, 'Whiteboard loose in Room C-03', 'The whiteboard in Room C-03 is loose on one side and could fall.', 'Room C-03', 'High', 'In Progress', '2026-12-14 09:07:00', '2026-12-14 13:07:00', NULL);
INSERT INTO complaints (id, ref_no, student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at) VALUES (12, 'CMP-0012', 4, 5, 'Slow Wi-Fi in hostel common room', 'Wi-Fi speed in the hostel common room is extremely slow during evening hours.', 'Boys Hostel common room', 'Low', 'Pending', '2026-12-15 09:00:00', '2026-12-15 09:00:00', NULL);

DROP TABLE IF EXISTS complaint_updates;
CREATE TABLE complaint_updates (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  updated_by   INTEGER NOT NULL REFERENCES users(id),
  old_status   TEXT,
  new_status   TEXT    NOT NULL,
  remark       TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (1, 1, 2, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-02 09:31:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (2, 1, 1, 'Pending', 'In Progress', 'Work order issued to maintenance team.', '2026-12-02 12:31:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (3, 1, 1, 'In Progress', 'Resolved', 'Access point restarted and firmware updated.', '2026-12-03 15:24:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (4, 2, 3, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-03 09:24:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (5, 2, 1, 'Pending', 'In Progress', 'Work order issued to maintenance team.', '2026-12-03 12:24:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (6, 2, 1, 'In Progress', 'Resolved', 'Projector lamp replaced.', '2026-12-05 15:10:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (7, 3, 4, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-05 09:10:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (8, 3, 1, 'Pending', 'In Progress', 'Work order issued to maintenance team.', '2026-12-05 12:10:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (9, 3, 1, 'In Progress', 'Resolved', 'Faulty breaker replaced by electrician.', '2026-12-06 15:03:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (10, 4, 2, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-06 09:03:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (11, 4, 1, 'Pending', 'In Progress', 'Carpenter assigned, replacement chairs ordered.', '2026-12-06 13:03:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (12, 5, 3, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-07 09:56:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (13, 5, 1, 'Pending', 'In Progress', 'Work order issued to maintenance team.', '2026-12-07 12:56:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (14, 5, 1, 'In Progress', 'Resolved', 'Software updated on all 30 PCs.', '2026-12-10 15:35:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (15, 6, 4, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-09 09:42:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (16, 6, 1, 'Pending', 'In Progress', 'Network team checking the switch.', '2026-12-09 13:42:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (17, 7, 2, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-10 09:35:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (18, 8, 3, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-11 09:28:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (19, 8, 1, 'Pending', 'Rejected', 'Water coolers are handled by the Admin Block, complaint forwarded.', '2026-12-12 15:21:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (20, 9, 4, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-12 09:21:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (21, 10, 2, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-13 09:14:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (22, 11, 3, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-14 09:07:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (23, 11, 1, 'Pending', 'In Progress', 'Maintenance team scheduled for tomorrow.', '2026-12-14 13:07:00');
INSERT INTO complaint_updates (id, complaint_id, updated_by, old_status, new_status, remark, created_at) VALUES (24, 12, 4, NULL, 'Pending', 'Complaint submitted by student.', '2026-12-15 09:00:00');

CREATE INDEX idx_complaints_student ON complaints(student_id);
CREATE INDEX idx_complaints_status  ON complaints(status);
CREATE INDEX idx_updates_complaint  ON complaint_updates(complaint_id);

COMMIT;
PRAGMA foreign_keys = ON;
