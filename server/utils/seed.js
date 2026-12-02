/**
 * Seed script — run with `npm run seed` after the schema in database.sql
 * has been imported. Safe to re-run: it checks for existing rows first.
 *
 * All seeded user accounts share the password: Passw0rd!123
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const { pool } = require('../config/db');

const SAMPLE_PASSWORD = 'Passw0rd!123';

async function seed() {
  const conn = await pool.getConnection();
  try {
    const [[{ count }]] = await conn.query('SELECT COUNT(*) as count FROM users');
    if (count > 0) {
      console.log('ℹ️  Users table is not empty — skipping seed to avoid duplicates.');
      console.log('   (Delete existing rows first if you want to reseed.)');
      return;
    }

    const hash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

    console.log('Seeding users...');
    const [admin] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('System Admin', 'admin@college.edu', :hash, 'admin', '9000000001')",
      { hash }
    );
    const [fac1] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('Dr. Ananya Rao', 'ananya.rao@college.edu', :hash, 'faculty', '9000000002')",
      { hash }
    );
    const [fac2] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('Dr. Vikram Shah', 'vikram.shah@college.edu', :hash, 'faculty', '9000000003')",
      { hash }
    );
    const [stu1] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('Arjun Mehta', 'arjun.mehta@student.edu', :hash, 'student', '9000000004')",
      { hash }
    );
    const [stu2] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('Priya Nair', 'priya.nair@student.edu', :hash, 'student', '9000000005')",
      { hash }
    );
    const [stu3] = await conn.query(
      "INSERT INTO users (name, email, password, role, phone) VALUES ('Rohan Gupta', 'rohan.gupta@student.edu', :hash, 'student', '9000000006')",
      { hash }
    );

    console.log('Seeding faculty profiles...');
    const [facultyRow1] = await conn.query(
      'INSERT INTO faculty (user_id, employee_code, department_id, designation, max_students) VALUES (:userId, :code, 1, :desig, :max)',
      { userId: fac1.insertId, code: 'FAC001', desig: 'Associate Professor', max: 15 }
    );
    const [facultyRow2] = await conn.query(
      'INSERT INTO faculty (user_id, employee_code, department_id, designation, max_students) VALUES (:userId, :code, 2, :desig, :max)',
      { userId: fac2.insertId, code: 'FAC002', desig: 'Assistant Professor', max: 10 }
    );

    console.log('Seeding student profiles...');
    const [studentRow1] = await conn.query(
      `INSERT INTO students (user_id, roll_no, department_id, year_of_study, cgpa, skills, faculty_guide_id, placement_status)
       VALUES (:userId, 'CSE2023001', 1, 3, 8.50, 'JavaScript,React,Node.js,MySQL', :facultyId, 'ongoing')`,
      { userId: stu1.insertId, facultyId: facultyRow1.insertId }
    );
    const [studentRow2] = await conn.query(
      `INSERT INTO students (user_id, roll_no, department_id, year_of_study, cgpa, skills, faculty_guide_id, placement_status)
       VALUES (:userId, 'IT2023002', 2, 3, 9.10, 'Python,Django,Machine Learning', :facultyId, 'applied')`,
      { userId: stu2.insertId, facultyId: facultyRow2.insertId }
    );
    await conn.query(
      `INSERT INTO students (user_id, roll_no, department_id, year_of_study, cgpa, skills, faculty_guide_id, placement_status)
       VALUES (:userId, 'CSE2023003', 1, 3, 7.80, 'Java,Spring Boot,SQL', :facultyId, 'not_started')`,
      { userId: stu3.insertId, facultyId: facultyRow1.insertId }
    );

    console.log('Seeding companies...');
    const [c1] = await conn.query(
      `INSERT INTO companies (name, hr_name, hr_email, hr_phone, location, website, industry, status)
       VALUES ('TechNova Solutions', 'Sneha Kapoor', 'hr@technova.com', '9123456780', 'Bengaluru, India', 'https://technova.com', 'Software', 'active')`
    );
    const [c2] = await conn.query(
      `INSERT INTO companies (name, hr_name, hr_email, hr_phone, location, website, industry, status)
       VALUES ('DataForge Analytics', 'Rahul Verma', 'hr@dataforge.com', '9123456781', 'Hyderabad, India', 'https://dataforge.com', 'Data Analytics', 'active')`
    );
    const [c3] = await conn.query(
      `INSERT INTO companies (name, hr_name, hr_email, hr_phone, location, website, industry, status)
       VALUES ('GreenBuild Infra', 'Meena Iyer', 'hr@greenbuild.com', '9123456782', 'Chennai, India', 'https://greenbuild.com', 'Construction', 'active')`
    );

    console.log('Seeding internship drives...');
    const [d1] = await conn.query(
      `INSERT INTO internship_drives (company_id, title, description, required_skills, package_amount, duration_weeks, mode, openings, eligible_department_id, min_cgpa, application_deadline, start_date, status, created_by)
       VALUES (:companyId, 'Full Stack Developer Intern', 'Work on production React/Node applications.', 'JavaScript,React,Node.js', 25000.00, 12, 'hybrid', 5, 1, 7.0, '2026-08-15', '2026-09-01', 'open', :adminId)`,
      { companyId: c1.insertId, adminId: admin.insertId }
    );
    const [d2] = await conn.query(
      `INSERT INTO internship_drives (company_id, title, description, required_skills, package_amount, duration_weeks, mode, openings, eligible_department_id, min_cgpa, application_deadline, start_date, status, created_by)
       VALUES (:companyId, 'Data Analyst Intern', 'Analyze large datasets and build dashboards.', 'Python,SQL,Machine Learning', 20000.00, 10, 'online', 3, 2, 7.5, '2026-08-20', '2026-09-05', 'open', :adminId)`,
      { companyId: c2.insertId, adminId: admin.insertId }
    );
    await conn.query(
      `INSERT INTO internship_drives (company_id, title, description, required_skills, package_amount, duration_weeks, mode, openings, eligible_department_id, min_cgpa, application_deadline, start_date, status, created_by)
       VALUES (:companyId, 'Site Engineering Intern', 'Assist in on-site civil engineering projects.', 'AutoCAD,Project Management', 15000.00, 8, 'offline', 2, 5, 6.5, '2026-08-10', '2026-08-25', 'open', :adminId)`,
      { companyId: c3.insertId, adminId: admin.insertId }
    );

    console.log('Seeding internships...');
    await conn.query(
      `INSERT INTO internships (student_id, drive_id, company_id, role_title, start_date, end_date, package_amount, mode, status, approved_by, approved_at)
       VALUES (:studentId, :driveId, :companyId, 'Full Stack Developer Intern', '2026-09-01', '2026-11-24', 25000.00, 'hybrid', 'approved', :facultyUserId, '2026-07-01 10:00:00')`,
      { studentId: studentRow1.insertId, driveId: d1.insertId, companyId: c1.insertId, facultyUserId: fac1.insertId }
    );
    await conn.query(
      `INSERT INTO internships (student_id, drive_id, company_id, role_title, package_amount, mode, status)
       VALUES (:studentId, :driveId, :companyId, 'Data Analyst Intern', 20000.00, 'online', 'pending')`,
      { studentId: studentRow2.insertId, driveId: d2.insertId, companyId: c2.insertId }
    );

    console.log('Seeding announcements...');
    await conn.query(
      `INSERT INTO announcements (title, content, target_role, created_by) VALUES
       ('Internship Portal Live', 'The internship tracker portal is now live for the 2026-27 academic year.', 'all', :adminId)`,
      { adminId: admin.insertId }
    );
    await conn.query(
      `INSERT INTO announcements (title, content, target_role, created_by) VALUES
       ('Resume Upload Deadline', 'All students must upload resumes by August 5th, 2026.', 'student', :adminId)`,
      { adminId: admin.insertId }
    );

    console.log('✅ Seed complete. All sample accounts use password: Passw0rd!123');
    console.log('   admin@college.edu (admin)');
    console.log('   ananya.rao@college.edu / vikram.shah@college.edu (faculty)');
    console.log('   arjun.mehta@student.edu / priya.nair@student.edu / rohan.gupta@student.edu (student)');
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
