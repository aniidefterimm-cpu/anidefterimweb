CREATE TABLE customer_delivery (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 details TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
