-- ===========================================================================
-- AgriMarket V4 - roll back online payments and settlements to COD-only
-- Keeps the useful COD delivery/payment tracking columns (payment_status,
-- delivered_at) and removes every gateway/settlement artefact.
-- Compatible with H2 (MODE=PostgreSQL) and PostgreSQL.
-- ===========================================================================

-- Any historical online orders become cash-on-delivery orders.
UPDATE orders
SET payment_method = 'COD'
WHERE payment_method <> 'COD';

-- Cash orders are paid only once delivered; everything else stays pending.
UPDATE orders
SET payment_status = CASE WHEN status = 'DELIVERED' THEN 'PAID' ELSE 'PENDING' END;

-- Remove the settlement link from orders before dropping its table.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS fk_orders_settlement;
DROP INDEX IF EXISTS idx_orders_settlement;
ALTER TABLE orders DROP COLUMN IF EXISTS settlement_id;

-- Gateway reference is no longer stored.
ALTER TABLE orders DROP COLUMN IF EXISTS payment_reference;

-- Drop the online-payment and settlement tables entirely.
DROP TABLE IF EXISTS settlements;
DROP TABLE IF EXISTS payments;
