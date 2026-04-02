from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Alert, AlertRule, AlertSeverity, Campaign, MetricType, RuleOperator, User
from app.schemas import AlertOut, WSNotificationPayload
from app.ws_manager import manager

if TYPE_CHECKING:
    pass

logger = logging.getLogger(__name__)


def _ctr(c: Campaign) -> float:
    if c.impressions <= 0:
        return 0.0
    return (c.clicks / c.impressions) * 100.0


def _spend_ratio(c: Campaign) -> float:
    if c.budget <= 0:
        return 0.0
    return (c.spend / c.budget) * 100.0


def _conversion_rate(c: Campaign) -> float:
    if c.clicks <= 0:
        return 0.0
    return (c.conversions / c.clicks) * 100.0


def _metric_value(c: Campaign, mt: MetricType) -> float:
    if mt == MetricType.CTR:
        return _ctr(c)
    if mt == MetricType.SPEND_RATIO:
        return _spend_ratio(c)
    if mt == MetricType.IMPRESSIONS:
        return float(c.impressions)
    if mt == MetricType.CONVERSION_RATE:
        return _conversion_rate(c)
    return 0.0


def _compare(op: RuleOperator, value: float, threshold: float) -> bool:
    if op == RuleOperator.GT:
        return value > threshold
    if op == RuleOperator.GTE:
        return value >= threshold
    if op == RuleOperator.LT:
        return value < threshold
    if op == RuleOperator.LTE:
        return value <= threshold
    if op == RuleOperator.EQ:
        return abs(value - threshold) < 1e-9
    return False


def evaluate_rules(db: Session) -> list[tuple[int, Alert]]:
    """Create alerts for breached rules; return (user_id, alert) for WebSocket fan-out."""
    stmt = (
        select(AlertRule, Campaign, User)
        .join(Campaign, AlertRule.campaign_id == Campaign.id)
        .join(User, Campaign.user_id == User.id)
        .where(
            AlertRule.enabled.is_(True),
            Campaign.deleted_at.is_(None),
        )
    )
    rows = db.execute(stmt).all()
    out: list[tuple[int, Alert]] = []
    recent_cutoff = datetime.now(timezone.utc) - timedelta(minutes=10)
    for rule, campaign, user in rows:
        value = _metric_value(campaign, rule.metric_type)
        if not _compare(rule.operator, value, rule.threshold):
            continue
        dup = (
            db.query(Alert)
            .filter(
                Alert.rule_id == rule.id,
                Alert.created_at >= recent_cutoff,
            )
            .first()
        )
        if dup:
            continue
        severity = AlertSeverity.WARNING
        if rule.metric_type == MetricType.SPEND_RATIO and value >= rule.threshold * 1.1:
            severity = AlertSeverity.CRITICAL
        msg = (
            f"Rule #{rule.id} ({rule.metric_type.value}): value {value:.4f} "
            f"{rule.operator.value} threshold {rule.threshold}"
        )
        alert = Alert(
            campaign_id=campaign.id,
            rule_id=rule.id,
            severity=severity,
            message=msg,
        )
        db.add(alert)
        db.flush()
        out.append((user.id, alert))
    if out:
        db.commit()
        for _, a in out:
            db.refresh(a)
    return out


async def broadcast_new_alerts(pairs: list[tuple[int, Alert]]) -> None:
    for user_id, alert in pairs:
        payload = WSNotificationPayload(alert=AlertOut.model_validate(alert))
        await manager.broadcast_user(user_id, payload.model_dump(mode="json"))


async def alert_loop(interval_seconds: float) -> None:
    from app.database import SessionLocal

    while True:
        await asyncio.sleep(interval_seconds)
        db = SessionLocal()
        try:
            pairs = evaluate_rules(db)
            if pairs:
                await broadcast_new_alerts(pairs)
                logger.info("alert_engine: created %s alerts", len(pairs))
        except Exception:
            logger.exception("alert_engine error")
            db.rollback()
        finally:
            db.close()
