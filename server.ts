import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("garbage.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    rule TEXT NOT NULL,
    description TEXT
  );
  
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Add sample data if empty
const count = db.prepare("SELECT count(*) as count FROM schedule").get() as { count: number };
if (count.count === 0) {
  const insert = db.prepare("INSERT INTO schedule (category, rule, description) VALUES (?, ?, ?)");
  insert.run("燃えるゴミ", "毎週月・木曜日", "生ごみ、紙くずなど");
  insert.run("プラスチック・金属", "毎週火曜日", "プラスチック容器、かん、金属類");
  insert.run("古紙・段ボール", "毎週金曜日", "新聞、雑誌、段ボール");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/schedule", (req, res) => {
    const rows = db.prepare("SELECT * FROM schedule").all();
    res.json(rows);
  });

  app.post("/api/schedule", (req, res) => {
    const { items } = req.body;
    
    const deleteStmt = db.prepare("DELETE FROM schedule");
    const insertStmt = db.prepare("INSERT INTO schedule (category, rule, description) VALUES (?, ?, ?)");
    
    const transaction = db.transaction((items) => {
      deleteStmt.run();
      for (const item of items) {
        insertStmt.run(item.category, item.rule, item.description);
      }
    });
    
    transaction(items);
    res.json({ success: true });
  });

  app.get("/api/settings", (req, res) => {
    const rows = db.prepare("SELECT * FROM settings").all();
    const settings = rows.reduce((acc, row) => ({ ...acc, [row.key]: row.value }), {});
    res.json(settings);
  });

  app.post("/api/settings", (req, res) => {
    const { key, value } = req.body;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
