import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { initDB, run, get, all } from "./db.js";
import { authRequired, requireRole, loginHandler, registerHandler, ensureInitialAdmin } from "./auth.js";

// Initialize DB and ensure default admin exists
await initDB();
await ensureInitialAdmin();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// --- AUTH ROUTES ---
app.post("/api/auth/login", loginHandler);
app.post("/api/auth/register", authRequired, requireRole("admin"), registerHandler);
app.get("/api/auth/me", authRequired, async (req, res) => {
  const user = await get("SELECT id, username, full_name, role, email FROM users WHERE id = $1", [req.user.id]);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// --- DASHBOARD STATS ---
app.get("/api/dashboard/stats", authRequired, async (req, res) => {
  const scheduleRow = await get("SELECT COUNT(*) as count FROM schedules");
  const subjectRow = await get("SELECT COUNT(*) as count FROM subjects");
  const teacherRow = await get("SELECT COUNT(*) as count FROM teachers");
  const roomRow = await get("SELECT COUNT(*) as count FROM rooms");
  const recentSchedules = await all(`
    SELECT s.*, sub.subject_name, t.name as teacher_name, r.room_name 
    FROM schedules s
    JOIN subjects sub ON s.subject_id = sub.id
    JOIN teachers t ON s.teacher_id = t.id
    JOIN rooms r ON s.room_id = r.id
    ORDER BY s.created_at DESC LIMIT 5
  `);
  res.json({
    stats: {
      schedules: parseInt(scheduleRow?.count) || 0,
      subjects: parseInt(subjectRow?.count) || 0,
      teachers: parseInt(teacherRow?.count) || 0,
      rooms: parseInt(roomRow?.count) || 0,
    },
    recentSchedules
  });
});

// --- ROOMS ROUTES ---
app.get("/api/rooms", authRequired, async (req, res) => {
  res.json(await all("SELECT * FROM rooms ORDER BY room_name ASC"));
});
app.post("/api/rooms", authRequired, requireRole("admin"), async (req, res) => {
  const { room_name, capacity, location } = req.body;
  const result = await get(
    "INSERT INTO rooms (room_name, capacity, location) VALUES ($1, $2, $3) RETURNING id",
    [room_name, capacity, location]
  );
  res.status(201).json({ ok: true, id: result.id });
});
app.put("/api/rooms/:id", authRequired, requireRole("admin"), async (req, res) => {
  const { room_name, capacity, location } = req.body;
  await run("UPDATE rooms SET room_name=$1, capacity=$2, location=$3 WHERE id=$4", [room_name, capacity, location, req.params.id]);
  res.json({ ok: true });
});
app.delete("/api/rooms/:id", authRequired, requireRole("admin"), async (req, res) => {
  await run("DELETE FROM rooms WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// --- TEACHERS ROUTES ---
app.get("/api/teachers", authRequired, async (req, res) => {
  res.json(await all("SELECT * FROM teachers ORDER BY name ASC"));
});
app.post("/api/teachers", authRequired, requireRole("admin"), async (req, res) => {
  const { name, email, department } = req.body;
  const result = await get(
    "INSERT INTO teachers (name, email, department) VALUES ($1, $2, $3) RETURNING id",
    [name, email, department]
  );
  res.status(201).json({ ok: true, id: result.id });
});
app.put("/api/teachers/:id", authRequired, requireRole("admin"), async (req, res) => {
  const { name, email, department } = req.body;
  await run("UPDATE teachers SET name=$1, email=$2, department=$3 WHERE id=$4", [name, email, department, req.params.id]);
  res.json({ ok: true });
});
app.delete("/api/teachers/:id", authRequired, requireRole("admin"), async (req, res) => {
  await run("DELETE FROM teachers WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// --- SUBJECTS ROUTES ---
app.get("/api/subjects", authRequired, async (req, res) => {
  res.json(await all("SELECT * FROM subjects ORDER BY subject_name ASC"));
});
app.post("/api/subjects", authRequired, requireRole("admin"), async (req, res) => {
  const { subject_code, subject_name, units } = req.body;
  const result = await get(
    "INSERT INTO subjects (subject_code, subject_name, units) VALUES ($1, $2, $3) RETURNING id",
    [subject_code, subject_name, units]
  );
  res.status(201).json({ ok: true, id: result.id });
});
app.put("/api/subjects/:id", authRequired, requireRole("admin"), async (req, res) => {
  const { subject_code, subject_name, units } = req.body;
  await run("UPDATE subjects SET subject_code=$1, subject_name=$2, units=$3 WHERE id=$4", [subject_code, subject_name, units, req.params.id]);
  res.json({ ok: true });
});
app.delete("/api/subjects/:id", authRequired, requireRole("admin"), async (req, res) => {
  await run("DELETE FROM subjects WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// --- SCHEDULES ROUTES ---
app.get("/api/schedules", authRequired, async (req, res) => {
  res.json(await all(`
    SELECT s.*, sub.subject_name, sub.subject_code, t.name as teacher_name, r.room_name 
    FROM schedules s
    JOIN subjects sub ON s.subject_id = sub.id
    JOIN teachers t ON s.teacher_id = t.id
    JOIN rooms r ON s.room_id = r.id
    ORDER BY s.day_of_week, s.time_start
  `));
});
app.post("/api/schedules", authRequired, requireRole("admin"), async (req, res) => {
  const { subject_id, teacher_id, room_id, section, day_of_week, time_start, time_end } = req.body;

  // Conflict Detection
  const roomConflict = await get(
    `SELECT 1 FROM schedules WHERE room_id=$1 AND day_of_week=$2 AND ((time_start < $3 AND time_end > $4) OR (time_start >= $4 AND time_start < $3))`,
    [room_id, day_of_week, time_end, time_start]
  );
  if (roomConflict) return res.status(409).json({ error: "Room is already booked for this time slot." });

  const teacherConflict = await get(
    `SELECT 1 FROM schedules WHERE teacher_id=$1 AND day_of_week=$2 AND ((time_start < $3 AND time_end > $4) OR (time_start >= $4 AND time_start < $3))`,
    [teacher_id, day_of_week, time_end, time_start]
  );
  if (teacherConflict) return res.status(409).json({ error: "Teacher is already scheduled for another class at this time." });

  const result = await get(
    "INSERT INTO schedules (subject_id, teacher_id, room_id, section, day_of_week, time_start, time_end) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id",
    [subject_id, teacher_id, room_id, section, day_of_week, time_start, time_end]
  );
  res.status(201).json({ ok: true, id: result.id });
});
app.put("/api/schedules/:id", authRequired, requireRole("admin"), async (req, res) => {
  const { subject_id, teacher_id, room_id, section, day_of_week, time_start, time_end } = req.body;
  await run(
    `UPDATE schedules SET subject_id=$1, teacher_id=$2, room_id=$3, section=$4, day_of_week=$5, time_start=$6, time_end=$7, updated_at=NOW() WHERE id=$8`,
    [subject_id, teacher_id, room_id, section, day_of_week, time_start, time_end, req.params.id]
  );
  res.json({ ok: true });
});
app.delete("/api/schedules/:id", authRequired, requireRole("admin"), async (req, res) => {
  await run("DELETE FROM schedules WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// --- USERS ROUTES (Admin Only) ---
app.get("/api/users", authRequired, requireRole("admin"), async (req, res) => {
  res.json(await all("SELECT id, username, full_name, role, email, created_at FROM users ORDER BY username ASC"));
});
app.put("/api/users/:id", authRequired, requireRole("admin"), async (req, res) => {
  const { full_name, role, email } = req.body;
  await run("UPDATE users SET full_name=$1, role=$2, email=$3 WHERE id=$4", [full_name, role, email, req.params.id]);
  res.json({ ok: true });
});
app.delete("/api/users/:id", authRequired, requireRole("admin"), async (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "Cannot delete yourself." });
  await run("DELETE FROM users WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Connected to Supabase PostgreSQL`);
});
