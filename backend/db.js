import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function initDB() {
  // Create tables if they don't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'teacher', 'viewer')),
      email TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id SERIAL PRIMARY KEY,
      room_name TEXT NOT NULL,
      capacity INTEGER DEFAULT 40,
      location TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      department TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id SERIAL PRIMARY KEY,
      subject_code TEXT NOT NULL UNIQUE,
      subject_name TEXT NOT NULL,
      units INTEGER DEFAULT 3,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id SERIAL PRIMARY KEY,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      section TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      time_start TEXT NOT NULL,
      time_end TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // Migrate day_of_week constraint to MWF / TTHS / Sunday
  try {
    const res = await pool.query(`
      SELECT conname FROM pg_constraint
      WHERE conrelid = 'schedules'::regclass AND contype = 'c'
    `);
    for (const row of res.rows) {
      await pool.query(`ALTER TABLE schedules DROP CONSTRAINT "${row.conname}"`);
    }
    await pool.query(`
      ALTER TABLE schedules ADD CONSTRAINT schedules_day_of_week_check
      CHECK (day_of_week IN ('MWF','TTHS','Sunday'))
    `);
    console.log("[DB] day_of_week constraint set to MWF / TTHS / Sunday.");
  } catch (err) {
    console.log("[DB] Constraint note:", err.message);
  }

  console.log("[DB] Supabase tables initialized.");
}

export async function run(sql, params = []) {
  await pool.query(sql, params);
}

export async function get(sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows[0] || null;
}

export async function all(sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows;
}

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn({
      run: (sql, params) => client.query(sql, params),
      get: async (sql, params) => { const r = await client.query(sql, params); return r.rows[0] || null; },
      all: async (sql, params) => { const r = await client.query(sql, params); return r.rows; },
    });
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export default { initDB, run, get, all, tx };
