# CampusFix — Campus Complaint & Maintenance Management System

CSE-494 Software Project Management · Final-term Project (Fall 2026)
COMSATS University Islamabad, Sahiwal Campus

A web application where **students** report problems with university facilities (classrooms, laboratories,
furniture, electricity, internet) and the **administrator** reviews complaints, updates their status and
generates a complaint summary report.

---

## 1. Technology stack

| Layer | Technology |
|---|---|
| Runtime / server | Node.js (v22.13+; built and tested on v24) with Express 4 |
| Views | EJS server-side templates, custom responsive CSS (light and dark themes), a small amount of plain JavaScript |
| Database | **SQLite**, a single local file (`database/campus_complaints.db`) through Node's built-in `node:sqlite` module |
| Security | Passwords hashed with `crypto.scrypt` and salt; sessions in HttpOnly cookies; role-based access control |
| Testing | Node's built-in test runner (`node:test`) |

No AI or machine learning, no external APIs, no cloud services, no payment gateway, and no CDN.
Everything runs offline on `localhost`.

## 2. How to run

```bash
npm install        # installs express, ejs, express-session
npm start          # http://localhost:3000
```

The database is created and filled with demo data on first start.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@cuisahiwal.edu.pk` | `admin123` |
| Student | `student@cuisahiwal.edu.pk` | `student123` |

Other scripts:

```bash
npm run seed       # reset the database to fresh demo data
npm run export-db  # write the full database (schema + data) to database/export.sql
npm test           # run the 8 automated test cases
npm run dev        # auto-restart when files change
```

To use another port, set `PORT=4000` before `npm start`.

## 3. Functional modules (3 of the 3 allowed)

| # | Module | Features | Code |
|---|---|---|---|
| 1 | **User Authentication & Access Management** | Student registration, login for both roles, logout, role-based route protection | `src/routes/auth.js`, `src/middleware.js` |
| 2 | **Complaint Submission & Tracking** (Student) | Submit a complaint (category, title, location, priority, description), list own complaints with status tabs and search, complaint detail with progress stepper | `src/routes/student.js`, `views/student/*` |
| 3 | **Complaint Administration & Reporting** (Admin) | Dashboard, view and filter all complaints, update status with remark, summary report (status, category, priority, daily trend, resolution rate, average resolution time), print to PDF | `src/routes/admin.js`, `views/admin/*` |

### Additional features (2 of the 2 allowed)
1. **Status history timeline with admin remarks.** Every status change is stored in `complaint_updates`, and the student sees it on the complaint page.
2. **CSV export.** The admin can download complaints, including the current filters, as a spreadsheet (`/admin/export.csv`).

## 4. Compliance with the mandatory project limitations

| # | Limitation | How this project complies |
|---|---|---|
| 1 | Completed within 3 days | Scope is limited to the 3 modules above |
| 2 | Max 3 functional modules | 3 modules (section 3) |
| 3 | Only one database type | SQLite only |
| 4 | Max 2 user roles | `student`, `admin` (enforced by a `CHECK` constraint) |
| 5 | Max 5 tables | 4 tables: `users`, `categories`, `complaints`, `complaint_updates` |
| 6 | No AI / ML / ChatGPT / automation tools | None used |
| 7 | No payment / external APIs / cloud | None used; runs fully offline |
| 8 | At least 3 working functionalities | Register/login, submit complaint, track complaint, view/filter complaints, update status, summary report, CSV export |
| 10 | Max 2 extra features | Status timeline and CSV export |
| 12 | At least 3 test cases incl. 1 negative | 8 automated tests: 4 positive, 4 negative |

## 5. Database design

```
users (id, name, email UNIQUE, reg_no, department, password_hash, role[student|admin], created_at)
categories (id, name UNIQUE, description, icon)
complaints (id, ref_no UNIQUE, student_id → users, category_id → categories, title, description,
            location, priority[Low|Medium|High], status[Pending|In Progress|Resolved|Rejected],
            created_at, updated_at, resolved_at)
complaint_updates (id, complaint_id → complaints, updated_by → users, old_status, new_status, remark, created_at)
```

- Live database: `database/campus_complaints.db`
- SQL export for submission: `database/export.sql`

**Complaint workflow:** `Pending → In Progress → Resolved`, or `Rejected`.
A remark is required when a complaint is marked Resolved or Rejected.

## 6. Test cases (`tests/app.test.js`)

| ID | Type | Test case | Expected result |
|---|---|---|---|
| TC-01 | Positive | Student registers and signs in | Redirected to the student dashboard |
| TC-02 | Positive | Student submits a valid complaint | Saved with status *Pending* and a reference `CMP-xxxx` |
| TC-03 | Positive | Admin marks a complaint Resolved with a remark | Status updated, `resolved_at` set, history row added |
| TC-04 | Positive | Admin opens the summary report and CSV export | Correct totals and 100% resolution rate shown; CSV contains the complaint |
| TC-05 | **Negative** | Login with a wrong password | HTTP 401, "Invalid email or password" |
| TC-06 | **Negative** | Submit a complaint with an empty title and a short description | HTTP 400, validation errors, nothing saved |
| TC-07 | **Negative** | Student opens an admin page | HTTP 403; a signed-out user is redirected to login |
| TC-08 | **Negative** | Duplicate registration; resolving without a remark | HTTP 400 with an error message in both cases |

Latest run: **8 passed, 0 failed.**

## 7. Project structure

```
server.js               entry point (opens DB, seeds, starts server)
src/
  app.js                Express app factory (sessions, views, routes)
  db.js                 SQLite schema + password hashing
  seed.js               default categories, admin account, demo data
  export.js             database → SQL export
  constants.js          statuses, priorities, departments
  middleware.js         login / role guards
  icons.js              inline SVG icons
  routes/auth.js        Module 1
  routes/student.js     Module 2
  routes/admin.js       Module 3 + CSV export
views/                  EJS templates (partials, student/, admin/)
public/css/style.css    design system (responsive, light and dark)
public/js/app.js        UI enhancements (theme, menu, counters)
database/               SQLite DB file + export.sql
tests/app.test.js       automated test cases
```
