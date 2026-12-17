CREATE TABLE IF NOT EXISTS product_gallery (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK(position BETWEEN 0 AND 11),
  url TEXT NOT NULL,
  PRIMARY KEY(product_id, position),
  UNIQUE(product_id, url)
);
CREATE INDEX IF NOT EXISTS product_gallery_url ON product_gallery(url);
INSERT OR IGNORE INTO product_gallery(product_id,position,url)
SELECT id,0,image FROM products WHERE image<>'';
