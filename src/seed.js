// Seeds default categories, the administrator account and demo data.
// Runs automatically on first start; `npm run seed` resets the database.
const fs = require('fs');
const { open, DB_PATH, hashPassword } = require('./db');

const CATEGORIES = [
  ['Classroom', 'Projectors, boards, lighting, fans and AC in classrooms', 'book'],
  ['Laboratory', 'Computers, lab equipment and software in labs', 'cpu'],
  ['Furniture', 'Broken chairs, desks, benches and cupboards', 'box'],
  ['Electricity', 'Power outages, faulty sockets, switches and wiring', 'zap'],
  ['Internet', 'Wi-Fi coverage, LAN ports and slow connectivity', 'wifi'],
  ['Other', 'Any other campus facility issue', 'alert'],
];

function stamp(daysAgo, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, (daysAgo * 7) % 60, 0, 0);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`;
}

function seed(db, { demo = true } = {}) {
  const insCat = db.prepare('INSERT OR IGNORE INTO categories (name, description, icon) VALUES (?, ?, ?)');
  for (const c of CATEGORIES) insCat.run(...c);

  const hasAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!hasAdmin) {
    db.prepare(`INSERT INTO users (name, email, reg_no, department, password_hash, role)
                VALUES (?, ?, ?, ?, ?, 'admin')`)
      .run('Facilities Administrator', 'admin@cuisahiwal.edu.pk', 'ADMIN-01', 'Estate & Maintenance Office', hashPassword('admin123'));
  }

  if (!demo) return;
  const hasStudents = db.prepare("SELECT id FROM users WHERE role = 'student' LIMIT 1").get();
  if (hasStudents) return;

  const insUser = db.prepare(`INSERT INTO users (name, email, reg_no, department, password_hash, role)
                              VALUES (?, ?, ?, ?, ?, 'student')`);
  const s1 = insUser.run('Ali Raza', 'student@cuisahiwal.edu.pk', 'FA23-BSE-001', 'Software Engineering', hashPassword('student123')).lastInsertRowid;
  const s2 = insUser.run('Ayesha Khan', 'ayesha@cuisahiwal.edu.pk', 'FA23-BSE-045', 'Software Engineering', hashPassword('student123')).lastInsertRowid;
  const s3 = insUser.run('Hamza Iqbal', 'hamza@cuisahiwal.edu.pk', 'FA23-BCS-112', 'Computer Science', hashPassword('student123')).lastInsertRowid;
  const adminId = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get().id;
  const cat = Object.fromEntries(db.prepare('SELECT id, name FROM categories').all().map((r) => [r.name, r.id]));

  // [student, category, title, description, location, priority, status, daysAgo, resolvedAfterDays, remark]
  const demoRows = [
    [s1, 'Internet', 'Wi-Fi not working in Block B', 'The Wi-Fi network has been unavailable in Block B since the morning. Students cannot access the LMS during class.', 'Academic Block B, 1st floor', 'High', 'Resolved', 13, 1, 'Access point restarted and firmware updated.'],
    [s2, 'Classroom', 'Projector flickering in Room C-12', 'The projector screen keeps flickering and turns off after 10 minutes, which interrupts lectures.', 'Room C-12', 'Medium', 'Resolved', 12, 2, 'Projector lamp replaced.'],
    [s3, 'Electricity', 'Sockets not working in Lab 3', 'Half of the power sockets in Lab 3 are dead. Students cannot charge laptops during lab sessions.', 'Computer Lab 3', 'High', 'Resolved', 10, 1, 'Faulty breaker replaced by electrician.'],
    [s1, 'Furniture', 'Broken chairs in Room A-05', 'Around six chairs in Room A-05 have broken arms and loose legs. It is unsafe to sit on them.', 'Room A-05', 'Medium', 'In Progress', 9, null, 'Carpenter assigned, replacement chairs ordered.'],
    [s2, 'Laboratory', 'Outdated software in Networking Lab', 'Packet Tracer version installed on lab PCs is outdated and cannot open the assignment files.', 'Networking Lab', 'Low', 'Resolved', 8, 3, 'Software updated on all 30 PCs.'],
    [s3, 'Internet', 'LAN ports dead in Library', 'LAN ports on the second floor of the library are not providing any connection.', 'Central Library, 2nd floor', 'Medium', 'In Progress', 6, null, 'Network team checking the switch.'],
    [s1, 'Classroom', 'AC leaking water in Room B-08', 'The air conditioner drips water onto the front desks. The floor becomes slippery.', 'Room B-08', 'High', 'Pending', 5, null, null],
    [s2, 'Other', 'Water cooler not cooling', 'The water cooler near the cafeteria is supplying warm water.', 'Near Cafeteria', 'Low', 'Rejected', 4, 1, 'Water coolers are handled by the Admin Block, complaint forwarded.'],
    [s3, 'Electricity', 'Corridor lights off in Block A', 'Corridor lights on the ground floor of Block A are not working, it is dark after 5 PM.', 'Academic Block A, ground floor', 'Medium', 'Pending', 3, null, null],
    [s1, 'Laboratory', 'Two PCs not booting in Lab 1', 'PC-14 and PC-17 in Lab 1 show a blank screen and do not boot.', 'Computer Lab 1', 'Medium', 'Pending', 2, null, null],
    [s2, 'Furniture', 'Whiteboard loose in Room C-03', 'The whiteboard in Room C-03 is loose on one side and could fall.', 'Room C-03', 'High', 'In Progress', 1, null, 'Maintenance team scheduled for tomorrow.'],
    [s3, 'Internet', 'Slow Wi-Fi in hostel common room', 'Wi-Fi speed in the hostel common room is extremely slow during evening hours.', 'Boys Hostel common room', 'Low', 'Pending', 0, null, null],
  ];

  const insC = db.prepare(`INSERT INTO complaints
      (student_id, category_id, title, description, location, priority, status, created_at, updated_at, resolved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const setRef = db.prepare('UPDATE complaints SET ref_no = ? WHERE id = ?');
  const insU = db.prepare(`INSERT INTO complaint_updates (complaint_id, updated_by, old_status, new_status, remark, created_at)
                           VALUES (?, ?, ?, ?, ?, ?)`);

  db.exec('BEGIN');
  try {
    for (const [sid, c, title, desc, loc, pri, status, ago, after, remark] of demoRows) {
      const created = stamp(ago, 9);
      const closed = after != null ? stamp(ago - after, 15) : null;
      const updated = closed || (status === 'In Progress' ? stamp(ago, 13) : created);
      const id = insC.run(sid, cat[c], title, desc, loc, pri, status, created, updated,
        status === 'Resolved' ? closed : null).lastInsertRowid;
      setRef.run(refNo(id), id);
      insU.run(id, sid, null, 'Pending', 'Complaint submitted by student.', created);
      if (status === 'Resolved' || status === 'Rejected') {
        if (status === 'Resolved') insU.run(id, adminId, 'Pending', 'In Progress', 'Work order issued to maintenance team.', stamp(ago, 12));
        insU.run(id, adminId, status === 'Resolved' ? 'In Progress' : 'Pending', status, remark, closed);
      } else if (status === 'In Progress') {
        insU.run(id, adminId, 'Pending', 'In Progress', remark, updated);
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

function refNo(id) {
  return `CMP-${String(id).padStart(4, '0')}`;
}

module.exports = { seed, refNo, CATEGORIES };

if (require.main === module) {
  if (process.argv.includes('--reset')) {
    for (const f of [DB_PATH, `${DB_PATH}-wal`, `${DB_PATH}-shm`]) if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  const db = open();
  seed(db);
  console.log(`Database ready at ${DB_PATH}`);
  db.close();
}
