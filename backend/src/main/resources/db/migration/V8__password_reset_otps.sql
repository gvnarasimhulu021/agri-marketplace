-- ===========================================================================
-- AgriMarket V8 - password reset OTPs share email_otps with sign-up OTPs,
-- isolated by purpose so the two flows never overwrite each other.
-- ===========================================================================

ALTER TABLE email_otps ADD COLUMN purpose VARCHAR(20) NOT NULL DEFAULT 'SIGNUP';
ALTER TABLE email_otps ALTER COLUMN registration_data DROP NOT NULL;

ALTER TABLE email_otps DROP CONSTRAINT uk_email_otps_email;
ALTER TABLE email_otps ADD CONSTRAINT uk_email_otps_email_purpose UNIQUE (email, purpose);
