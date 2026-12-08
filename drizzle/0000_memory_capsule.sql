CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE videos (id TEXT PRIMARY KEY, contributor TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', category TEXT NOT NULL, original TEXT NOT NULL, processed TEXT, thumbnail TEXT, created_at TEXT NOT NULL, duration REAL NOT NULL DEFAULT 0, size INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'uploading', included INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, trim_start REAL NOT NULL DEFAULT 0, trim_end REAL, crop INTEGER NOT NULL DEFAULT 0, width INTEGER NOT NULL DEFAULT 0, height INTEGER NOT NULL DEFAULT 0, mime TEXT NOT NULL, owner TEXT NOT NULL, upload_id TEXT, error TEXT, probe TEXT);
--> statement-breakpoint
CREATE TABLE parts (video_id TEXT NOT NULL REFERENCES videos(id), part_number INTEGER NOT NULL, etag TEXT NOT NULL, size INTEGER NOT NULL, PRIMARY KEY(video_id,part_number));
--> statement-breakpoint
CREATE TABLE messages (id TEXT PRIMARY KEY, contributor TEXT NOT NULL, prompt TEXT NOT NULL, body TEXT NOT NULL, kind TEXT NOT NULL, created_at TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0, include_film INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE jobs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, progress REAL NOT NULL DEFAULT 0, log TEXT NOT NULL DEFAULT '', output TEXT, duration REAL, published INTEGER NOT NULL DEFAULT 0, snapshot TEXT NOT NULL, lease_token TEXT, lease_until TEXT, attempts INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE UNIQUE INDEX one_active_render ON jobs(kind) WHERE kind='compilation' AND status IN ('queued','running');
--> statement-breakpoint
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
