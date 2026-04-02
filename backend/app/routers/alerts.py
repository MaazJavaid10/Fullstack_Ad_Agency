from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Alert, Campaign, User
from app.schemas import AlertOut

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertOut])
def list_alerts(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    unread_only: bool = False,
) -> list[Alert]:
    q = (
        db.query(Alert)
        .join(Campaign, Alert.campaign_id == Campaign.id)
        .filter(
            Campaign.user_id == user.id,
            Campaign.deleted_at.is_(None),
        )
    )
    if unread_only:
        q = q.filter(Alert.read_at.is_(None))
    q = q.order_by(Alert.created_at.desc())
    return list(q.offset(skip).limit(limit).all())


@router.post("/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_read(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> Response:
    """Mark all unread alerts read for campaigns owned by this user."""
    now = datetime.now(timezone.utc)
    own_ids = select(Campaign.id).where(
        Campaign.user_id == user.id,
        Campaign.deleted_at.is_(None),
    )
    stmt = (
        update(Alert)
        .where(
            Alert.campaign_id.in_(own_ids),
            Alert.read_at.is_(None),
        )
        .values(read_at=now)
    )
    db.execute(stmt)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{alert_id}/read", response_model=AlertOut)
def mark_read(
    alert_id: int,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
) -> Alert:
    a = db.get(Alert, alert_id)
    if a is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    c = db.get(Campaign, a.campaign_id)
    if c is None or c.user_id != user.id:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.read_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(a)
    return a
