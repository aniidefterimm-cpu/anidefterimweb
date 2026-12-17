ALTER TABLE products ADD COLUMN deleted_at INTEGER;
CREATE INDEX products_deleted_at ON products(deleted_at);
CREATE TRIGGER prevent_deleted_product_publish BEFORE UPDATE ON products
WHEN OLD.deleted_at IS NOT NULL AND (NEW.active<>0 OR NEW.deleted_at IS NULL)
BEGIN SELECT RAISE(ABORT,'product_deleted'); END;
