from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import AlertSeverity, MetricType, RuleOperator


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    created_at: datetime


class CampaignBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client: str = Field(..., min_length=1, max_length=255)
    status: str = Field(..., min_length=1, max_length=64)
    budget: float = Field(ge=0)
    spend: float = Field(ge=0)
    impressions: int = Field(ge=0)
    clicks: int = Field(ge=0)
    conversions: int = Field(ge=0)
    revenue: float = Field(ge=0)
    trend_series: list[dict[str, Any]] | None = None


class CampaignCreate(CampaignBase):
    pass


class CampaignUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    client: str | None = Field(None, min_length=1, max_length=255)
    status: str | None = Field(None, min_length=1, max_length=64)
    budget: float | None = Field(None, ge=0)
    spend: float | None = Field(None, ge=0)
    impressions: int | None = Field(None, ge=0)
    clicks: int | None = Field(None, ge=0)
    conversions: int | None = Field(None, ge=0)
    revenue: float | None = Field(None, ge=0)
    trend_series: list[dict[str, Any]] | None = None


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    client: str
    status: str
    budget: float
    spend: float
    impressions: int
    clicks: int
    conversions: int
    revenue: float
    trend_series: list[dict[str, Any]] | None
    created_at: datetime
    updated_at: datetime


class AlertRuleCreate(BaseModel):
    metric_type: MetricType
    operator: RuleOperator
    threshold: float
    enabled: bool = True


class AlertRuleUpdate(BaseModel):
    metric_type: MetricType | None = None
    operator: RuleOperator | None = None
    threshold: float | None = None
    enabled: bool | None = None


class AlertRuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    campaign_id: int
    metric_type: MetricType
    operator: RuleOperator
    threshold: float
    enabled: bool


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    campaign_id: int
    rule_id: int | None
    severity: AlertSeverity
    message: str
    read_at: datetime | None
    created_at: datetime


class WSNotificationPayload(BaseModel):
    type: str = "alert"
    alert: AlertOut
