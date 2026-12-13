"""Admin endpoints for reviewing and approving Karma submissions.

Only an authenticated user whose email is listed in the ADMIN_EMAILS env var
(comma separated) may approve/reject. If ADMIN_EMAILS is empty, any
authenticated user may act (development convenience) - set it in production.
"""
import os

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth_models import Registration
from ..database import get_db
from ..models import TreeSubmission, KarmaSubmission
from .auth import get_current_user

router = APIRouter(prefix="/api/admin", tags=["Admin"])


def _is_admin(user: Registration) -> bool:
    allowed = [e.strip().lower() for e in os.getenv("ADMIN_EMAILS", "").split(",") if e.strip()]
    if not allowed:
        return True  # dev mode
    return (user.email or "").lower() in allowed


def _require_admin(user: Registration):
    if not _is_admin(user):
        raise HTTPException(status_code=403, detail="Admin access required.")


@router.post("/submissions/tree/{submission_id}/approve")
def approve_tree(
    submission_id: int,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    row = db.query(TreeSubmission).filter(TreeSubmission.id == submission_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Submission not found.")
    if row.status in ("approved", "completed"):
        return {"status": row.status, "message": "Already approved."}
    if row.status in ("rejected", "failed"):
        raise HTTPException(status_code=400, detail="Cannot approve a rejected/failed submission.")
    row.status = "approved"
    db.commit()
    db.refresh(row)
    return {"status": row.status, "message": "Approved. Mudra points credited."}


@router.post("/submissions/tree/{submission_id}/reject")
def reject_tree(
    submission_id: int,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    row = db.query(TreeSubmission).filter(TreeSubmission.id == submission_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Submission not found.")
    if row.status in ("approved", "completed"):
        raise HTTPException(status_code=400, detail="Cannot reject an already approved submission.")
    row.status = "rejected"
    db.commit()
    db.refresh(row)
    return {"status": row.status, "message": "Rejected."}


@router.post("/submissions/karma/{submission_id}/approve")
def approve_karma(
    submission_id: int,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    row = db.query(KarmaSubmission).filter(KarmaSubmission.id == submission_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Submission not found.")
    if row.status in ("approved", "completed"):
        return {"status": row.status, "message": "Already approved."}
    if row.status in ("rejected", "failed"):
        raise HTTPException(status_code=400, detail="Cannot approve a rejected/failed submission.")
    row.status = "approved"
    db.commit()
    db.refresh(row)
    return {"status": row.status, "message": "Approved. Mudra points credited."}


@router.post("/submissions/karma/{submission_id}/reject")
def reject_karma(
    submission_id: int,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    row = db.query(KarmaSubmission).filter(KarmaSubmission.id == submission_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Submission not found.")
    if row.status in ("approved", "completed"):
        raise HTTPException(status_code=400, detail="Cannot reject an already approved submission.")
    row.status = "rejected"
    db.commit()
    db.refresh(row)
    return {"status": row.status, "message": "Rejected."}
