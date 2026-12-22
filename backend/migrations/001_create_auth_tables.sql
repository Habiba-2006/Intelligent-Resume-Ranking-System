BEGIN;

-- ============================================
-- 1. RECRUITER ACCOUNTS
-- ============================================

CREATE TABLE recruiters (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,

    hashed_password VARCHAR(255),
    google_id VARCHAR(255) UNIQUE,

    company VARCHAR(150),
    designation VARCHAR(100),
    industry VARCHAR(100),
    country VARCHAR(100),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT recruiters_email_normalized
        CHECK (email = LOWER(BTRIM(email))),

    CONSTRAINT recruiters_name_valid
        CHECK (CHAR_LENGTH(BTRIM(full_name)) >= 2),

    CONSTRAINT recruiters_auth_method_required
        CHECK (
            hashed_password IS NOT NULL
            OR google_id IS NOT NULL
        )
);


-- ============================================
-- 2. EMAIL VERIFICATION
-- ============================================

CREATE TABLE email_verifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    recruiter_id BIGINT NOT NULL UNIQUE
        REFERENCES recruiters(id)
        ON DELETE CASCADE,

    otp_hash VARCHAR(255) NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    attempts INTEGER NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================
-- 3. PASSWORD RESET
-- ============================================

CREATE TABLE password_resets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    recruiter_id BIGINT NOT NULL UNIQUE
        REFERENCES recruiters(id)
        ON DELETE CASCADE,

    otp_hash VARCHAR(255) NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    attempts INTEGER NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================
-- 4. AUTHENTICATION SESSIONS
-- ============================================

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY,

    recruiter_id BIGINT NOT NULL
        REFERENCES recruiters(id)
        ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    remember_me BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT auth_sessions_valid_expiration
        CHECK (expires_at > created_at)
);

CREATE INDEX idx_auth_sessions_recruiter
    ON auth_sessions(recruiter_id);

CREATE INDEX idx_auth_sessions_expiration
    ON auth_sessions(expires_at);


-- ============================================
-- 5. AUTHENTICATION RATE LIMITS
-- ============================================

CREATE TABLE auth_rate_limits (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    action VARCHAR(50) NOT NULL,

    identifier_hash VARCHAR(64) NOT NULL,

    attempt_count INTEGER NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),

    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    blocked_until TIMESTAMPTZ,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT auth_rate_limits_unique_identifier
        UNIQUE (action, identifier_hash)
);

CREATE INDEX idx_auth_rate_limits_updated_at
    ON auth_rate_limits(updated_at);


COMMIT;