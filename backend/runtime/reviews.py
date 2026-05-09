"""Runtime 层 — 审核路由

GET  /api/reviews/pending
POST /api/reviews
GET  /api/claims/{claim_id}/reviews
"""

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..repo.impl import (
    SQLClaimLineRepo,
    SQLClaimRepo,
    SQLNotificationRepo,
    SQLPaymentRepo,
    SQLReviewRepo,
    SQLSubmissionRepo,
)
from ..service.review import (
    ReviewError,
    find_pending_reviews,
    get_review_history,
    submit_review,
)
from ..types.enums import LineDecision
from ..types.review import ReviewLineDecision
from . import session as session_store
from .deps import get_current_user, get_db
from .response import error, ok

router = APIRouter(tags=["审核"])


class LineReviewBody(BaseModel):
    line_id: str
    line_decision: str
    reject_reason: str | None = None
    evidence_note: str | None = None


class SubmitReviewBody(BaseModel):
    claim_id: str
    submission_id: str
    line_reviews: list[LineReviewBody]
    review_note: str | None = None


@router.get("/api/reviews/pending")
def route_pending(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
):
    items, total = find_pending_reviews(
        claim_repo=SQLClaimRepo(db),
        page=page,
        page_size=page_size,
    )
    return ok(
        {
            "items": [item.model_dump(mode="json") for item in items],
            "page": {
                "page": page,
                "page_size": page_size,
                "total": total,
                "total_pages": (total + page_size - 1) // page_size,
            },
        }
    )


@router.post("/api/reviews", status_code=201)
def route_submit(
    body: SubmitReviewBody,
    user: session_store.Session = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    decisions = [
        ReviewLineDecision(
            line_id=d.line_id,
            line_decision=LineDecision(d.line_decision),
            reject_reason=d.reject_reason,
            evidence_note=d.evidence_note,
        )
        for d in body.line_reviews
    ]

    try:
        result = submit_review(
            claim_repo=SQLClaimRepo(db),
            submission_repo=SQLSubmissionRepo(db),
            claim_line_repo=SQLClaimLineRepo(db),
            review_repo=SQLReviewRepo(db),
            payment_repo=SQLPaymentRepo(db),
            notification_repo=SQLNotificationRepo(db),
            claim_id=body.claim_id,
            submission_id=body.submission_id,
            reviewer_id=user.account_id,
            decisions=decisions,
            review_note=body.review_note,
        )
    except ReviewError as e:
        return error(409 if e.code == "NOT_LATEST_SUBMISSION" else 422, e.message)
    return ok(result.model_dump(mode="json"), message="审核已提交")


@router.get("/api/claims/{claim_id}/reviews")
def route_history(
    claim_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
):
    reviews = get_review_history(
        review_repo=SQLReviewRepo(db),
        claim_id=claim_id,
    )
    return ok(
        {
            "items": [r.model_dump(mode="json") for r in reviews],
        }
    )
