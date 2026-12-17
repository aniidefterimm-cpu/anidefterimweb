CREATE TABLE product_images (
  id TEXT PRIMARY KEY,
  object_key TEXT UNIQUE NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
