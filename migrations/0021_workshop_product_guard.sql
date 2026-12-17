CREATE TRIGGER IF NOT EXISTS keep_last_workshop_product
BEFORE UPDATE ON products
WHEN OLD.active=1 AND OLD.deleted_at IS NULL AND OLD.product_type IN ('photo','letter')
 AND (NEW.active<>1 OR NEW.deleted_at IS NOT NULL OR NEW.product_type IS NOT OLD.product_type)
 AND NOT EXISTS(SELECT 1 FROM products p WHERE p.id<>OLD.id AND p.product_type=OLD.product_type AND p.active=1 AND p.deleted_at IS NULL)
BEGIN SELECT RAISE(ABORT,'last_workshop_product'); END;
CREATE TRIGGER IF NOT EXISTS keep_last_workshop_product_delete
BEFORE DELETE ON products
WHEN OLD.active=1 AND OLD.deleted_at IS NULL AND OLD.product_type IN ('photo','letter')
 AND NOT EXISTS(SELECT 1 FROM products p WHERE p.id<>OLD.id AND p.product_type=OLD.product_type AND p.active=1 AND p.deleted_at IS NULL)
BEGIN SELECT RAISE(ABORT,'last_workshop_product'); END;
