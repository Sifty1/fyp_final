# 📘 Academic Management System — Technical Specification

## 🧩 Base Setup

**Framework & Tools:**

- **Next.js 14**
- **Supabase** (Authentication + PostgreSQL + Storage)
- **Shadcn UI** (UI Components)
- **Tailwind CSS** (Styling)
- **Framer Motion** (Animations)
- **Recharts** (Charts & Graphs)
- **jsPDF / pdf-lib** (PDF Reports)
- **qrcode** (QR-based Attendance)
- **Zustand** (State Management)

**User Roles:**

- **Admin**
- **Teacher**
- **Student**

Authentication and route access are handled using **Supabase Auth** with **middleware-based role validation**.

---

## 🧱 Core Functional Flow

### 1️⃣ Authentication

- **Login** is the only public route.
- **Signup** is role-restricted:
  - **Admin** can create **Teachers**.
  - **Teachers** can create **Students**.
- Each created user receives an **email invitation via Supabase** to set their password.

**Profiles Table Fields:**

```
id, full_name, role, email, added_by, created_at
```

---

### 2️⃣ Admin Role

#### Dashboard Features:

- Manage Teachers (Add / Delete)
- View All Users (role, creator, creation date)
- View Audit Logs of Teacher Activity
- View Analytics:
  - Active Teachers
  - Lessons Count
  - Attendance Overview
  - Quiz Statistics
- Generate Full Reports (PDF or CSV)

#### API Routes:

```
POST   /api/admin/teacher
DELETE /api/admin/teacher/:id
GET    /api/admin/users
GET    /api/admin/logs
GET    /api/admin/analytics
```

#### UI Pages:

```
/admin/dashboard
/admin/teachers
/admin/logs
/admin/analytics
```

---

### 3️⃣ Teacher Role

#### Dashboard Features:

- Manage Students (Add / Delete)
- Create / Delete Lessons
- Create / Delete Quizzes
- View Student Performance (Charts)
- Record Attendance:
  - Manually
  - QR Code based
- Generate Student Reports (PDF)

#### API Routes:

```
POST   /api/teacher/student
DELETE /api/teacher/student/:id
POST   /api/teacher/lesson
POST   /api/teacher/quiz
GET    /api/teacher/students
POST   /api/teacher/attendance/manual
POST   /api/teacher/attendance/qr
GET    /api/teacher/student/:id/report
```

#### UI Pages:

```
/teacher/dashboard
/teacher/students
/teacher/lessons
/teacher/quizzes
/teacher/attendance
/teacher/reports
```

---

### 4️⃣ Student Role

#### Dashboard Features:

- View Lessons
- Attempt Quizzes
- Scan QR for Attendance
- View Attendance & Scores
- Download Lessons (PDF)

#### API Routes:

```
GET    /api/student/lessons
GET    /api/student/quiz/:id
POST   /api/student/quiz/submit
POST   /api/student/attendance/qr
GET    /api/student/records
```

#### UI Pages:

```
/student/dashboard
/student/lessons
/student/quizzes
/student/attendance
/student/records
```

---

## 🔐 Middleware Logic (Next.js)

**File:** `middleware.ts`

**Responsibilities:**

- Read the Supabase session.
- Extract role claim from JWT.
- Validate route access:
  - `/admin/**` → only Admin
  - `/teacher/**` → only Teacher
  - `/student/**` → only Student
- Redirect unauthorized users to `/login`.

---

## 🎨 UI & Components

**Libraries:**

- Shadcn UI → dashboards, tables, modals, buttons
- Framer Motion → smooth page transitions
- Tailwind CSS → responsive styling

**Shared Components:**

```
Sidebar → Role-based menu items
Header → Theme toggle + user profile dropdown
Charts → Dashboard analytics (Recharts)
PDF Generator → jsPDF / pdf-lib
QR Generator → qrcode
```

---

## 📊 Charts

**Recharts Usage:**

- **Teacher Dashboard:**

  - Student quiz performance
  - Attendance rate visualization

- **Admin Dashboard:**
  - Teacher activity overview
  - Lesson trends
  - Global statistics

---

## 🧾 PDF Reports

**Teacher Report Generation Includes:**

- Student name
- Teacher name
- Attendance summary
- Quiz scores
- Remarks & date

**Endpoint:**

```
GET /api/teacher/student/:id/report
```

---

## 📱 QR Attendance Flow

**Teacher Flow:**

1. Click “Generate QR” for the day.
2. API creates `attendance_session` record with:
   - `session_id`
   - `expiry`
3. QR generated using `qrcode` and displayed.

**Student Flow:**

1. Scan the displayed QR.
2. Client hits:
   ```
   POST /api/student/attendance/qr
   ```
   with `session_id`.
3. Server validates session and marks attendance.

---

## 🧮 State & Hooks

**State Management:** Zustand

**Custom Hooks:**

```
useUserRole()       → Manage role-based state
useAttendance()     → Handle attendance logic
useLessons()        → Manage lesson data
useQuizzes()        → Handle quiz actions
```

---

## 📁 File Structure

```
/app
 ├── (auth)
 │   └── login/page.jsx
 ├── (admin)
 │   ├── dashboard/page.jsx
 │   ├── teachers/page.jsx
 │   ├── logs/page.jsx
 │   └── analytics/page.jsx
 ├── (teacher)
 │   ├── dashboard/page.jsx
 │   ├── students/page.jsx
 │   ├── lessons/page.jsx
 │   ├── quizzes/page.jsx
 │   ├── attendance/page.jsx
 │   └── reports/page.jsx
 ├── (student)
 │   ├── dashboard/page.jsx
 │   ├── lessons/page.jsx
 │   ├── quizzes/page.jsx
 │   ├── attendance/page.jsx
 │   └── records/page.jsx
 ├── api/
 │   ├── admin/
 │   ├── teacher/
 │   ├── student/
 │   └── auth/
 └── components/
     ├── sidebar.jsx
     ├── header.jsx
     ├── charts.jsx
     ├── pdf-generator.jsx
     └── qr-generator.jsx
```

---

✅ **End of Document**
