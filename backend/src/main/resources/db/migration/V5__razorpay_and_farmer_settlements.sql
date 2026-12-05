ALTER TABLE users ADD COLUMN payout_account_name VARCHAR(120);
ALTER TABLE users ADD COLUMN payout_upi_id VARCHAR(120);
ALTER TABLE users ADD COLUMN payout_bank_name VARCHAR(120);
ALTER TABLE users ADD COLUMN payout_account_number VARCHAR(40);
ALTER TABLE users ADD COLUMN payout_ifsc_code VARCHAR(20);

ALTER TABLE orders ADD COLUMN razorpay_order_id VARCHAR(64);
ALTER TABLE orders ADD COLUMN razorpay_payment_id VARCHAR(64);
ALTER TABLE orders ADD COLUMN razorpay_signature VARCHAR(128);
ALTER TABLE orders ADD COLUMN payout_status VARCHAR(30) NOT NULL DEFAULT 'NOT_APPLICABLE';
ALTER TABLE orders ADD COLUMN payout_reference VARCHAR(100);
ALTER TABLE orders ADD COLUMN settled_at TIMESTAMP(6) WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN stock_deducted BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX idx_orders_razorpay_order ON orders (razorpay_order_id);
CREATE INDEX idx_orders_payout_status ON orders (payout_status);
