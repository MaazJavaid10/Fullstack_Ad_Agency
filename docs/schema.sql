-- Reference schema (PostgreSQL). Prefer Alembic as source of truth; run `alembic upgrade head`.

CREATE TYPE metrictype AS ENUM ('CTR', 'SPEND_RATIO', 'IMPRESSIONS', 'CONVERSION_RATE');
CREATE TYPE ruleoperator AS ENUM ('GT', 'GTE', 'LT', 'LTE', 'EQ');
CREATE TYPE alertseverity AS ENUM ('INFO', 'WARNING', 'CRITICAL');

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE campaigns (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    client VARCHAR(255) NOT NULL,
    status VARCHAR(64) NOT NULL,
    budget DOUBLE PRECISION NOT NULL,
    spend DOUBLE PRECISION NOT NULL,
    impressions INTEGER NOT NULL,
    clicks INTEGER NOT NULL,
    conversions INTEGER NOT NULL,
    revenue DOUBLE PRECISION NOT NULL,
    trend_series JSONB,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_campaigns_user_id ON campaigns(user_id);
CREATE INDEX ix_campaigns_client ON campaigns(client);
CREATE INDEX ix_campaigns_status ON campaigns(status);
CREATE INDEX ix_campaigns_deleted_at ON campaigns(deleted_at);

CREATE TABLE alert_rules (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    metric_type metrictype NOT NULL,
    operator ruleoperator NOT NULL,
    threshold DOUBLE PRECISION NOT NULL,
    enabled BOOLEAN NOT NULL
);
CREATE INDEX ix_alert_rules_campaign_id ON alert_rules(campaign_id);

CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    rule_id INTEGER REFERENCES alert_rules(id) ON DELETE SET NULL,
    severity alertseverity NOT NULL,
    message TEXT NOT NULL,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_alerts_campaign_id ON alerts(campaign_id);
CREATE INDEX ix_alerts_created_at ON alerts(created_at);
