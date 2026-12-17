CREATE TABLE product_imports(import_key TEXT PRIMARY KEY,product_id TEXT NOT NULL UNIQUE REFERENCES products(id),fingerprint TEXT NOT NULL,created_at INTEGER NOT NULL);
