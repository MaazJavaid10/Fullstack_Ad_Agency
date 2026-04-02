"""Create demo user and sample campaigns (run after migrations)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy.orm import Session

from app.auth_core import hash_password
from app.database import SessionLocal, engine
from app.models import AlertRule, Campaign, MetricType, RuleOperator, User


def seed() -> None:
    db: Session = SessionLocal()
    try:
        if db.query(User).filter(User.email == "demo@example.com").first():
            print("Seed already applied (demo@example.com exists).")
            return
        u = User(email="demo@example.com", hashed_password=hash_password("demo12345"))
        db.add(u)
        db.flush()
        trend = [{"day": f"D{i + 1}", "impressions": 1000 + i * 50, "clicks": 20 + i} for i in range(30)]
        c1 = Campaign(
            user_id=u.id,
            name="Spring Launch",
            client="Acme Co",
            status="active",
            budget=10000.0,
            spend=7500.0,
            impressions=500000,
            clicks=12000,
            conversions=340,
            revenue=42000.0,
            trend_series=trend,
        )
        c2 = Campaign(
            user_id=u.id,
            name="Retargeting Q2",
            client="Globex",
            status="paused",
            budget=5000.0,
            spend=4800.0,
            impressions=200000,
            clicks=5000,
            conversions=90,
            revenue=12000.0,
            trend_series=trend,
        )
        db.add_all([c1, c2])
        db.flush()
        db.add(
            AlertRule(
                campaign_id=c1.id,
                metric_type=MetricType.SPEND_RATIO,
                operator=RuleOperator.GTE,
                threshold=70.0,
                enabled=True,
            )
        )
        db.add(
            AlertRule(
                campaign_id=c1.id,
                metric_type=MetricType.CTR,
                operator=RuleOperator.LT,
                threshold=2.0,
                enabled=True,
            )
        )
        db.commit()
        print("Seeded demo@example.com / demo12345 with sample campaigns and rules.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
