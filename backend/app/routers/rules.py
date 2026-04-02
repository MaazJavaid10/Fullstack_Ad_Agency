from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import AlertRule, Campaign, User
from app.schemas import AlertRuleCreate, AlertRuleOut, AlertRuleUpdate

router = APIRouter(prefix="/campaigns", tags=["alert-rules"])


def _campaign_owned(db: Session, user: User, campaign_id: int) -> Campaign:
    c = db.get(Campaign, campaign_id)
    if c is None or c.user_id != user.id or c.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return c


@router.get("/{campaign_id}/alert-rules", response_model=list[AlertRuleOut])
def list_rules(
    campaign_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> list[AlertRule]:
    _campaign_owned(db, user, campaign_id)
    return list(db.query(AlertRule).filter(AlertRule.campaign_id == campaign_id).all())


@router.post(
    "/{campaign_id}/alert-rules",
    response_model=AlertRuleOut,
    status_code=status.HTTP_201_CREATED,
)
def create_rule(
    campaign_id: int,
    body: AlertRuleCreate,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> AlertRule:
    _campaign_owned(db, user, campaign_id)
    r = AlertRule(campaign_id=campaign_id, **body.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.patch("/{campaign_id}/alert-rules/{rule_id}", response_model=AlertRuleOut)
def update_rule(
    campaign_id: int,
    rule_id: int,
    body: AlertRuleUpdate,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> AlertRule:
    _campaign_owned(db, user, campaign_id)
    r = db.get(AlertRule, rule_id)
    if r is None or r.campaign_id != campaign_id:
        raise HTTPException(status_code=404, detail="Rule not found")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(r, k, v)
    db.commit()
    db.refresh(r)
    return r


@router.delete("/{campaign_id}/alert-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_rule(
    campaign_id: int,
    rule_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> None:
    _campaign_owned(db, user, campaign_id)
    r = db.get(AlertRule, rule_id)
    if r is None or r.campaign_id != campaign_id:
        raise HTTPException(status_code=404, detail="Rule not found")
    db.delete(r)
    db.commit()
