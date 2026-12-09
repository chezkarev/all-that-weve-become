CREATE INDEX IF NOT EXISTS current_take_lookup ON videos(contributor,category,created_at,id) WHERE status IN ('processing','pending','approved');
