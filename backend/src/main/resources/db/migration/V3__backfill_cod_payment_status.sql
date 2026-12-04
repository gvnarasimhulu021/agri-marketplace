-- ===========================================================================
-- AgriMarket V3 - backfill payment state for pre-V2 delivered cash orders
-- ===========================================================================

-- Before V2 every order was cash on delivery, so a delivered order had already
-- been paid in cash even though the new payment_status column starts as PENDING.
UPDATE orders
SET payment_status = 'PAID'
WHERE status = 'DELIVERED'
  AND payment_method = 'COD'
  AND payment_status = 'PENDING';
