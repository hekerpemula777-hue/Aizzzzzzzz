
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const initSqlJs = require("sql.js");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "devhub.sqlite");
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

fs.mkdirSync(DATA_DIR, { recursive: true });

app.disable("x-powered-by");
if (process.env.RENDER) app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "32kb" }));

app.use("/api/auth", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

let SQL, db, saveTimer;

const now = () => Date.now();

const q = (sql, params = []) => {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];

  while (stmt.step()) rows.push(stmt.getAsObject());

  stmt.free();
  return rows;
};

const run = (sql, params = []) => db.run(sql, params);

function writeDbNow() {
  if (!db) return;

  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, Buffer.from(db.export()));
  } catch (e) {
    console.error("Database save failed:", e.message);
  }
}

function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeDbNow, 180);
}

function token() {
  return crypto.randomBytes(32).toString("hex");
}

function clean(v, max = 160) {
  return String(v ?? "").trim().slice(0, max);
}

function cookieToken(req) {
  const raw = req.headers.cookie || "";
  const match = raw.match(/(?:^|;\s*)dh_session=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : "";
}

function currentUser(req) {
  const t = cookieToken(req);
  if (!t) return null;

  const row = q(`
    SELECT u.id,u.username,u.display_name,u.theme,u.role
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires=?
  `.replace("s.expires=?", "s.expires>?"), [
    crypto.createHash("sha256").update(t).digest("hex"),
    now()
  ])[0];

  return row || null;
}

function auth(req, res, next) {
  const user = currentUser(req);

  if (!user) {
    return res.status(401).json({ error: "Silakan masuk kembali." });
  }

  req.user = user;
  next();
}

function admin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Akses khusus developer." });
  }

  next();
}

function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.display_name,
    theme: u.theme || "violet",
    role: u.role
  };
}

(async () => {
  SQL = await initSqlJs();

  db = fs.existsSync(DB_FILE)
    ? new SQL.Database(fs.readFileSync(DB_FILE))
    : new SQL.Database();

  db.run(`
    PRAGMA foreign_keys=ON;

    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      theme TEXT NOT NULL DEFAULT 'violet',
      role TEXT NOT NULL DEFAULT 'user',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions(
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suggestions(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS messages(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS audit_logs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  const admins = q("SELECT id FROM users WHERE role='admin'");

  if (!admins.length) {
    const username = process.env.ADMIN_USER || "admin";
    const password =
      process.env.ADMIN_PASSWORD ||
      crypto.randomBytes(9).toString("base64url") + "aA1!";

    const hash = await bcrypt.hash(password, 12);

    run(
      "INSERT INTO users(username,password_hash,display_name,role,created_at) VALUES(?,?,?,?,?)",
      [username, hash, "Developer", "admin", now()]
    );

    console.log("\n=== AKUN ADMIN AWAL ===");
    console.log("Username:", username);
    console.log("Password:", password);
    console.log("Simpan password ini dengan aman.\n");
  }

  run("DELETE FROM sessions WHERE expires < ?", [now()]);
  saveDb();

  app.use(express.static(path.join(__dirname, "public"), {
    extensions: ["html"]
  }));

  app.get("/api/health", (req, res) => {
    res.json({ ok: true, app: "DevHub Pro" });
  });

  app.post("/api/auth/register", async (req, res) => {
    const username = clean(req.body.username, 20);
    const password = String(req.body.password || "");

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return res.status(400).json({
        error: "Username harus 3–20 karakter."
      });
    }

    if (password.length < 10) {
      return res.status(400).json({
        error: "Password minimal 10 karakter."
      });
    }

    if (q("SELECT id FROM users WHERE username=? COLLATE NOCASE", [username]).length) {
      return res.status(409).json({
        error: "Username sudah digunakan."
      });
    }

    const hash = await bcrypt.hash(password, 12);

    run(
      "INSERT INTO users(username,password_hash,display_name,created_at) VALUES(?,?,?,?)",
      [username, hash, username, now()]
    );

    saveDb();

    res.status(201).json({
      ok: true,
      message: "Akun dibuat. Silakan masuk."
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const username = clean(req.body.username, 20);
    const password = String(req.body.password || "");

    const u = q(
      "SELECT * FROM users WHERE username=? COLLATE NOCASE",
      [username]
    )[0];

    if (!u || !(await bcrypt.compare(password, u.password_hash))) {
      return res.status(401).json({
        error: "Username atau password salah."
      });
    }

    const raw = token();
    const hash = crypto.createHash("sha256").update(raw).digest("hex");

    run(
      "INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)",
      [hash, u.id, now() + SESSION_TTL]
    );

    run(
      "INSERT INTO audit_logs(user_id,action,created_at) VALUES(?,?,?)",
      [u.id, "login", now()]
    );

    saveDb();

    res.setHeader(
      "Set-Cookie",
      `dh_session=${raw}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
    );

    res.json({ user: publicUser(u) });
  });

  app.post("/api/auth/logout", (req, res) => {
    const t = cookieToken(req);

    if (t) {
      run(
        "DELETE FROM sessions WHERE token_hash=?",
        [crypto.createHash("sha256").update(t).digest("hex")]
      );
    }

    saveDb();

    res.setHeader(
      "Set-Cookie",
      "dh_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
    );

    res.json({ ok: true });
  });

  app.get("/api/me", auth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  app.patch("/api/profile", auth, (req, res) => {
    const displayName = clean(req.body.displayName, 48);

    const theme = [
      "violet",
      "ocean",
      "emerald",
      "sunset",
      "mono"
    ].includes(req.body.theme) ? req.body.theme : "violet";

    if (displayName.length < 2) {
      return res.status(400).json({
        error: "Nama tampilan minimal 2 karakter."
      });
    }

    run(
      "UPDATE users SET display_name=?,theme=? WHERE id=?",
      [displayName, theme, req.user.id]
    );

    saveDb();

    res.json({
      ok: true,
      user: publicUser(
        q("SELECT * FROM users WHERE id=?", [req.user.id])[0]
      )
    });
  });

  app.post("/api/suggestions", auth, (req, res) => {
    const category = clean(req.body.category, 40);
    const body = clean(req.body.body, 1200);

    if (!body) {
      return res.status(400).json({
        error: "Isi saran belum diisi."
      });
    }

    run(
      "INSERT INTO suggestions(user_id,name,category,body,created_at) VALUES(?,?,?,?,?)",
      [req.user.id, req.user.display_name, category || "Lainnya", body, now()]
    );

    saveDb();

    res.status(201).json({ ok: true });
  });

  app.post("/api/messages", (req, res) => {
    const name = clean(req.body.name, 80);
    const email = clean(req.body.email, 120);
    const body = clean(req.body.body, 1500);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !body) {
      return res.status(400).json({
        error: "Periksa nama, email, dan pesan."
      });
    }

    run(
      "INSERT INTO messages(name,email,body,created_at) VALUES(?,?,?,?)",
      [name, email, body, now()]
    );

    saveDb();

    res.status(201).json({ ok: true });
  });

  app.get("/api/admin/overview", auth, admin, (req, res) => {
    res.json({
      stats: {
        users: q("SELECT COUNT(*) n FROM users")[0].n,
        suggestions: q("SELECT COUNT(*) n FROM suggestions")[0].n,
        unreadSuggestions: q("SELECT COUNT(*) n FROM suggestions WHERE is_read=0")[0].n,
        messages: q("SELECT COUNT(*) n FROM messages")[0].n,
        unreadMessages: q("SELECT COUNT(*) n FROM messages WHERE is_read=0")[0].n
      },

      suggestions: q(
        "SELECT id,name,category,body,created_at,is_read FROM suggestions ORDER BY created_at DESC LIMIT 100"
      ),

      messages: q(
        "SELECT id,name,email,body,created_at,is_read FROM messages ORDER BY created_at DESC LIMIT 100"
      ),

      users: q(
        "SELECT id,username,display_name,role,created_at FROM users ORDER BY created_at DESC LIMIT 200"
      )
    });
  });

  app.patch("/api/admin/inbox/:type/:id", auth, admin, (req, res) => {
    const table =
      req.params.type === "suggestions" ? "suggestions" :
      req.params.type === "messages" ? "messages" : null;

    if (!table) {
      return res.status(400).json({
        error: "Jenis data tidak valid."
      });
    }

    run(
      `UPDATE ${table} SET is_read=? WHERE id=?`,
      [req.body.read ? 1 : 0, Number(req.params.id)]
    );

    saveDb();
    res.json({ ok: true });
  });

  app.delete("/api/admin/inbox/:type/:id", auth, admin, (req, res) => {
    const table =
      req.params.type === "suggestions" ? "suggestions" :
      req.params.type === "messages" ? "messages" : null;

    if (!table) {
      return res.status(400).json({
        error: "Jenis data tidak valid."
      });
    }

    run(
      `DELETE FROM ${table} WHERE id=?`,
      [Number(req.params.id)]
    );

    saveDb();
    res.json({ ok: true });
  });

  app.get("/api/admin/backup", auth, admin, (req, res) => {
    const data = Buffer.from(db.export());

    res.setHeader("Content-Type", "application/vnd.sqlite3");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="devhub-backup.sqlite"'
    );

    res.send(data);
  });

  app.post("/api/admin/password", auth, admin, async (req, res) => {
    const oldPassword = String(req.body.oldPassword || "");
    const newPassword = String(req.body.newPassword || "");

    const u = q(
      "SELECT * FROM users WHERE id=?",
      [req.user.id]
    )[0];

    if (!(await bcrypt.compare(oldPassword, u.password_hash))) {
      return res.status(400).json({
        error: "Password lama tidak cocok."
      });
    }

    if (newPassword.length < 12) {
      return res.status(400).json({
        error: "Password baru minimal 12 karakter."
      });
    }

    run(
      "UPDATE users SET password_hash=? WHERE id=?",
      [await bcrypt.hash(newPassword, 12), req.user.id]
    );

    saveDb();
    res.json({ ok: true });
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({
      error: "Terjadi kesalahan server."
    });
  });

  const server = app.listen(PORT, HOST, () => {
    console.log(`DevHub Pro berjalan di http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    console.log("Menyimpan database sebelum server berhenti...");

    clearTimeout(saveTimer);
    writeDbNow();

    server.close(() => process.exit(0));

    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);

})().catch(err => {
  console.error(err);
  process.exit(1);
});
