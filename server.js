const express = require("express");
const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3").verbose();
const { nanoid } = require("nanoid");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "urls.db");

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
  db.run(
    "CREATE TABLE IF NOT EXISTS urls (code TEXT PRIMARY KEY, url TEXT NOT NULL, created_at TEXT NOT NULL)"
  );
  db.run("CREATE INDEX IF NOT EXISTS idx_urls_url ON urls(url)");
});

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve(this);
    });
  });

const get = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row);
    });
  });

const normalizeUrl = (input) => {
  if (typeof input !== "string") {
    return null;
  }
  try {
    const parsed = new URL(input.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch (err) {
    return null;
  }
};

const insertMapping = async (code, url) => {
  try {
    await run(
      "INSERT INTO urls (code, url, created_at) VALUES (?, ?, datetime('now'))",
      [code, url]
    );
    return true;
  } catch (err) {
    if (err && err.code === "SQLITE_CONSTRAINT") {
      return false;
    }
    throw err;
  }
};

const createCode = async (url) => {
  for (let i = 0; i < 5; i += 1) {
    const code = nanoid(7);
    const inserted = await insertMapping(code, url);
    if (inserted) {
      return code;
    }
  }
  throw new Error("Failed to generate unique short code");
};

app.use(express.json({ limit: "1mb" }));

app.post("/api/shorten", async (req, res) => {
  const normalized = normalizeUrl(req.body?.url);
  if (!normalized) {
    res.status(400).json({ error: "Invalid URL" });
    return;
  }

  try {
    const existing = await get(
      "SELECT code FROM urls WHERE url = ? ORDER BY created_at DESC LIMIT 1",
      [normalized]
    );
    const code = existing?.code || (await createCode(normalized));
    const shortUrl = `${req.protocol}://${req.get("host")}/${code}`;

    res.json({ code, shortUrl, url: normalized });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.use(express.static(path.join(__dirname, "dist")));
app.use(express.static(path.join(__dirname, "public")));

app.get("/:code", async (req, res) => {
  const { code } = req.params;
  try {
    const row = await get("SELECT url FROM urls WHERE code = ?", [code]);
    if (!row) {
      res.status(404).send("Short link not found");
      return;
    }
    res.redirect(row.url);
  } catch (err) {
    console.error(err);
    res.status(500).send("Internal server error");
  }
});

app.listen(PORT, () => {
  console.log(`URL shortener listening on port ${PORT}`);
});
