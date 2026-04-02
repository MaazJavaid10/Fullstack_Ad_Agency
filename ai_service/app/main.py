import json
import logging
import uuid
from typing import Any, AsyncIterator

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from openai import OpenAI
from pydantic import BaseModel, Field

from app.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AI Generation Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    rid = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    response: Response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    logger.info(
        "%s %s -> %s",
        request.method,
        request.url.path,
        response.status_code,
        extra={"request_id": rid},
    )
    return response


class CopyBody(BaseModel):
    product: str = Field(..., min_length=1)
    tone: str = Field(default="professional")
    platform: str = Field(default="meta")
    word_limit: int = Field(default=120, ge=20, le=500)


class CopyResult(BaseModel):
    headline: str
    body: str
    cta: str


class SocialBody(BaseModel):
    product: str
    tone: str = "playful"
    platform: str = "instagram"


class HashtagBody(BaseModel):
    topic: str
    niche: str = "marketing"


class BriefPackBody(BaseModel):
    client_name: str = Field(..., min_length=1)
    industry: str = Field(..., min_length=1)
    objective: str = Field(..., min_length=1)
    audience: str = Field(..., min_length=1)
    budget: float = Field(ge=0)
    tone: str = Field(default="professional")
    formats: str = Field(default="video, static")
    channels: str = Field(default="meta, google, tiktok")


def _client() -> OpenAI | None:
    if not settings.openai_api_key:
        return None
    return OpenAI(api_key=settings.openai_api_key)


def _mock_copy(body: CopyBody) -> CopyResult:
    return CopyResult(
        headline=f"{body.product} — built for {body.platform}",
        body=(
            f"Discover {body.product} with a {body.tone} voice. "
            f"Under {body.word_limit} words, we focus on clarity and action."
        ),
        cta="Shop now",
    )


@app.get("/health")
def health() -> dict[str, Any]:
    key = (settings.openai_api_key or "").strip()
    return {
        "status": "ok",
        "model": settings.openai_model or "mock",
        "openai_configured": bool(key),
    }


def _mock_brief_pack(body: BriefPackBody) -> dict[str, Any]:
    product = f"{body.client_name} ({body.industry})"
    return {
        "headlines": [
            f"{body.client_name}: {body.objective[:60]}…",
            f"Built for {body.audience.split(',')[0].strip() or 'your audience'}",
            f"{body.tone.title()} storytelling for {body.industry}",
        ],
        "captions": [
            f"{product} — momentum on {body.channels.split(',')[0].strip() or 'social'} ✨",
            f"POV: {body.objective[:40]}… done right.",
            f"{body.tone.title()} voice. {body.formats.split(',')[0].strip() or 'Bold'} creative.",
            f"Save for your next {body.industry} launch.",
            f"Why teams trust {body.client_name}.",
        ],
        "hashtags": [f"#{body.client_name.replace(' ', '')[:12]}{i}" for i in range(10)],
        "ad_copy": {
            "headline": f"{body.client_name} — {body.objective[:50]}",
            "body": (
                f"Reach {body.audience} with {body.tone} creative across {body.channels}. "
                f"Budget-aware execution (~${body.budget:,.0f}) for {body.industry}."
            ),
            "cta": "Book a strategy call",
        },
        "channel_mix": {"Meta": 40, "Google": 35, "TikTok": 25},
        "hero_visual": (
            f"Hero: product-led {body.formats} — high contrast, 1 focal subject, "
            f"on-brand {body.tone} typography."
        ),
        "tone_guide": (
            f"{body.tone.title()} tone: clear claims, proof-led bullets, avoid jargon; "
            f"speak to {body.audience}."
        ),
    }


@app.post("/generate/brief-pack")
def generate_brief_pack(body: BriefPackBody) -> dict[str, Any]:
    """
    One structured response for the creative brief UI: copy, captions, hashtags, mix, visual, tone.
    """
    client = _client()
    if client is None:
        return _mock_brief_pack(body)
    chat = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a senior advertising strategist. Return JSON only with keys: "
                    "headlines (array of exactly 3 short strings), "
                    "captions (array of exactly 5 social captions), "
                    "hashtags (array of exactly 10 strings each starting with #), "
                    "ad_copy (object with headline, body, cta strings), "
                    "channel_mix (object: platform name string keys, integer percent values only, must sum to 100), "
                    "hero_visual (one string: art direction for a hero image or video), "
                    "tone_guide (one string: voice and copy rules). "
                    "Keep copy truthful and non-deceptive; no fake statistics."
                ),
            },
            {
                "role": "user",
                "content": body.model_dump_json(),
            },
        ],
        response_format={"type": "json_object"},
    )
    raw = chat.choices[0].message.content or "{}"
    data = json.loads(raw)

    def _list(k: str, n: int, fill: str) -> list[str]:
        v = data.get(k) or []
        if not isinstance(v, list):
            return [fill] * n
        out = [str(x) for x in v][:n]
        while len(out) < n:
            out.append(fill)
        return out

    ac = data.get("ad_copy") or {}
    if not isinstance(ac, dict):
        ac = {}
    mix = data.get("channel_mix") or {}
    if not isinstance(mix, dict):
        mix = {"Meta": 40, "Google": 35, "TikTok": 25}
    mix_out: dict[str, int] = {}
    for kk, vv in list(mix.items())[:8]:
        try:
            mix_out[str(kk)] = int(vv)
        except (TypeError, ValueError):
            continue
    if not mix_out:
        mix_out = {"Meta": 40, "Google": 35, "TikTok": 25}

    return {
        "headlines": _list("headlines", 3, body.client_name),
        "captions": _list("captions", 5, f"{body.client_name} — {body.objective[:40]}"),
        "hashtags": _list("hashtags", 10, f"#{body.client_name.replace(' ', '')[:10]}"),
        "ad_copy": {
            "headline": str(ac.get("headline") or body.client_name),
            "body": str(ac.get("body") or body.objective),
            "cta": str(ac.get("cta") or "Learn more"),
        },
        "channel_mix": mix_out,
        "hero_visual": str(data.get("hero_visual") or "Bold product hero, clean background."),
        "tone_guide": str(
            data.get("tone_guide") or f"{body.tone} voice for {body.audience}."
        ),
    }


@app.post("/generate/copy")
async def generate_copy(request: Request, body: CopyBody):
    accept = request.headers.get("accept", "")
    client = _client()

    if "text/event-stream" in accept.lower():
        return await _generate_copy_sse(body, client)

    if client is None:
        return _mock_copy(body)

    chat = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": "Respond with JSON only: headline, body, cta.",
            },
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "product": body.product,
                        "tone": body.tone,
                        "platform": body.platform,
                        "word_limit": body.word_limit,
                    }
                ),
            },
        ],
        response_format={"type": "json_object"},
    )
    raw = chat.choices[0].message.content or "{}"
    data = json.loads(raw)
    return CopyResult(
        headline=data.get("headline", ""),
        body=data.get("body", ""),
        cta=data.get("cta", ""),
    )


async def _generate_copy_sse(body: CopyBody, client: OpenAI | None) -> StreamingResponse:
    async def gen() -> AsyncIterator[str]:
        if client is None:
            text = _mock_copy(body).model_dump_json()
            for i in range(0, len(text), 24):
                chunk = text[i : i + 24]
                yield f"data: {json.dumps({'token': chunk})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
            return
        stream = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": "Write ad copy as JSON headline, body, cta."},
                {"role": "user", "content": body.model_dump_json()},
            ],
            stream=True,
        )
        for ev in stream:
            delta = ev.choices[0].delta.content or ""
            if delta:
                yield f"data: {json.dumps({'token': delta})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream")


@app.post("/generate/social")
def generate_social(body: SocialBody) -> dict[str, Any]:
    client = _client()
    if client is None:
        captions = [
            f"{body.product} energy on {body.platform} ✨ #{body.tone}",
            f"Why we love {body.product} — {body.tone} & bold.",
            f"Your {body.platform} feed called: it wants {body.product}.",
            f"POV: {body.product} just leveled up.",
            f"Save this for later — {body.product} inspo.",
        ]
        return {"captions": captions}
    chat = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": "Return JSON with key captions: array of exactly 5 short strings.",
            },
            {"role": "user", "content": body.model_dump_json()},
        ],
        response_format={"type": "json_object"},
    )
    raw = chat.choices[0].message.content or "{}"
    data = json.loads(raw)
    caps = data.get("captions") or []
    return {"captions": caps[:5]}


@app.post("/generate/hashtags")
def generate_hashtags(body: HashtagBody) -> dict[str, Any]:
    client = _client()
    if client is None:
        base = body.topic.replace(" ", "")[:20]
        tags = [f"#{base}{i}" for i in range(10)]
        return {"hashtags": tags}
    chat = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": "Return JSON hashtags: array of exactly 10 strings starting with #.",
            },
            {"role": "user", "content": body.model_dump_json()},
        ],
        response_format={"type": "json_object"},
    )
    raw = chat.choices[0].message.content or "{}"
    data = json.loads(raw)
    tags = data.get("hashtags") or []
    return {"hashtags": tags[:10]}
