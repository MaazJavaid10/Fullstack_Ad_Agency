from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Campaign, User
from app.schemas import CampaignCreate, CampaignOut, CampaignUpdate

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


@router.get("/meta/clients", response_model=list[str])
def list_distinct_clients(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> list[str]:
    """Distinct client names from your non-deleted campaigns (there is no separate clients table)."""
    rows = (
        db.query(Campaign.client)
        .filter(
            Campaign.user_id == user.id,
            Campaign.deleted_at.is_(None),
        )
        .distinct()
        .order_by(Campaign.client.asc())
        .all()
    )
    return [r[0] for r in rows]


@router.get("", response_model=list[CampaignOut])
def list_campaigns(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    sort: str = Query("created_at"),
    order: str = Query("desc", pattern="^(asc|desc)$"),
    status_filter: str | None = Query(None, alias="status"),
    client: str | None = None,
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
) -> list[Campaign]:
    q = db.query(Campaign).filter(
        Campaign.user_id == user.id,
        Campaign.deleted_at.is_(None),
    )
    if status_filter:
        q = q.filter(Campaign.status == status_filter)
    if client:
        q = q.filter(Campaign.client.ilike(f"%{client}%"))
    if date_from:
        q = q.filter(Campaign.created_at >= date_from)
    if date_to:
        q = q.filter(Campaign.created_at <= date_to)

    sort_col = getattr(Campaign, sort, None)
    if sort_col is None:
        sort_col = Campaign.created_at
    if order == "desc":
        q = q.order_by(desc(sort_col))
    else:
        q = q.order_by(asc(sort_col))

    return list(q.offset(skip).limit(limit).all())


@router.post("", response_model=CampaignOut, status_code=status.HTTP_201_CREATED)
def create_campaign(
    body: CampaignCreate,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> Campaign:
    c = Campaign(user_id=user.id, **body.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.get("/{campaign_id}", response_model=CampaignOut)
def get_campaign(
    campaign_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> Campaign:
    c = db.get(Campaign, campaign_id)
    if c is None or c.user_id != user.id or c.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return c


@router.put("/{campaign_id}", response_model=CampaignOut)
def update_campaign(
    campaign_id: int,
    body: CampaignUpdate,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> Campaign:
    c = db.get(Campaign, campaign_id)
    if c is None or c.user_id != user.id or c.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_campaign(
    campaign_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> None:
    c = db.get(Campaign, campaign_id)
    if c is None or c.user_id != user.id or c.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    c.deleted_at = datetime.now(timezone.utc)
    db.commit()
