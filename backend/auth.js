import "dotenv/config";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { get, run } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-12345";

export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: "12h" });
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export function requireRole(roles) {
  if (typeof roles === "string") roles = [roles];
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

export async function loginHandler(req, res) {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "Missing credentials" });

  const user = await get("SELECT * FROM users WHERE LOWER(username) = LOWER($1)", [username]);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      role: user.role,
      username: user.username,
      full_name: user.full_name
    }
  });
}

export async function registerHandler(req, res) {
  const { username, password, full_name, role, email } = req.body || {};
  if (!username || !password || !role || !full_name) return res.status(400).json({ error: "Missing fields" });

  const existing = await get("SELECT id FROM users WHERE LOWER(username) = LOWER($1)", [username]);
  if (existing) return res.status(409).json({ error: "Username already exists" });

  const hash = bcrypt.hashSync(password, 10);
  await run(
    "INSERT INTO users (username, password_hash, full_name, role, email) VALUES ($1, $2, $3, $4, $5)",
    [username, hash, full_name, role, email]
  );
  res.status(201).json({ username, role, full_name });
}

export async function ensureInitialAdmin() {
  try {
    const existing = await get("SELECT id FROM users WHERE LOWER(username) = 'admin'");
    if (!existing) {
      const hash = bcrypt.hashSync("123123", 10);
      await run(
        "INSERT INTO users (username, password_hash, full_name, role, email) VALUES ($1, $2, $3, $4, $5)",
        ["admin", hash, "System Administrator", "admin", "admin@scheduling.com"]
      );
      console.log("[AUTH] Default admin account created (admin / 123123)");
    } else {
      console.log("[AUTH] Admin account already exists.");
    }
  } catch (err) {
    console.error("[AUTH] Failed to ensure admin account:", err.message);
  }
}
