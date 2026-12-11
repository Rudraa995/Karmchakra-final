import json
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..auth_models import Registration
from ..database import get_db
from ..models import KarmaSubmission
from ..services.image_intake import (
    MAX_FILE_SIZE,
    ImageRejected,
    remove_saved_image,
    save_uploaded_image,
)
from ..services.photo_verification import FakePhotoError, enforce_real_photo
from .auth import get_current_user

router = APIRouter(prefix="/api/karma", tags=["Karma"])

# Server-side points. The client can never choose its own karma points.
DOMAIN_POINTS: dict[str, dict[str, int]] = {
    "arogya": {
        "health-awareness": 80,
        "fitness-session": 60,
        "blood-donation": 150,
        "health-camp": 130,
    },
    "samaj": {
        "volunteering-ngo": 90,
        "awareness-program": 70,
        "disaster-support": 150,
        "community-service": 80,
    },
    "suraksha": {
        "women-safety": 100,
        "scam-reporting": 70,
        "fake-news-reporting": 60,
        "life-saving": 150,
    },
    "vidya": {
        "career-counselling": 100,
        "digital-literacy": 80,
        "financial-literacy": 80,
        "teach-children": 90,
    },
    "seva": {
        "feed-hungry": 80,
        "donate-essentials": 60,
        "elderly-care": 90,
        "teach-support": 70,
    },
}

MAX_EVIDENCE = 5


def _validate_coordinates(latitude: Optional[float], longitude: Optional[float]) -> None:
    if latitude is not None and not -90 <= latitude <= 90:
        raise HTTPException(status_code=400, detail="Invalid latitude.")
    if longitude is not None and not -180 <= longitude <= 180:
        raise HTTPException(status_code=400, detail="Invalid longitude.")


def _row_to_dict(record: KarmaSubmission) -> dict:
    try:
        evidence = json.loads(record.evidence_paths or "[]")
    except Exception:
        evidence = []

    return {
        "id": record.id,
        "domain": record.domain,
        "activity_id": record.activity_id,
        "title": record.title,
        "location": record.location,
        "latitude": record.latitude,
        "longitude": record.longitude,
        "description": record.description,
        "status": record.status,
        "karma_points": record.karma_points,
        "evidence_paths": evidence,
        "created_at": record.created_at.isoformat(),
    }


@router.post("/{domain}/submit", status_code=201)
async def submit_karma(
    domain: str,
    activity_id: str = Form(...),
    title: str = Form(...),
    location: str = Form(...),
    description: str = Form(...),
    details: str = Form("{}"),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    evidence: list[UploadFile] = File(default=[]),
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    domain = domain.strip().lower()
    activity_id = activity_id.strip()

    if domain not in DOMAIN_POINTS:
        raise HTTPException(status_code=400, detail="Unknown karma domain.")
    if activity_id not in DOMAIN_POINTS[domain]:
        raise HTTPException(status_code=400, detail="Unknown karma activity.")

    title = title.strip()
    location = location.strip()
    description = description.strip()

    if not title:
        raise HTTPException(status_code=400, detail="Activity title is required.")
    if len(title) > 150:
        raise HTTPException(status_code=400, detail="Activity title is too long.")
    if not location:
        raise HTTPException(status_code=400, detail="Location is required.")
    if len(description) < 10:
        raise HTTPException(status_code=400, detail="Description must contain at least 10 characters.")
    if len(description) > 1000:
        raise HTTPException(status_code=400, detail="Description cannot exceed 1000 characters.")
    if not evidence:
        raise HTTPException(status_code=400, detail="Please upload at least one proof photo.")
    if len(evidence) > MAX_EVIDENCE:
        raise HTTPException(status_code=400, detail=f"Maximum {MAX_EVIDENCE} photos are allowed.")

    _validate_coordinates(latitude, longitude)

    saved_images = []
    saved_paths = []

    try:
        for upload in evidence:
            file_data = await upload.read(MAX_FILE_SIZE + 1)
            saved = save_uploaded_image(file_data, subfolder="karma")
            saved_images.append(saved)
            saved_paths.append(saved.display_url_path)

        # AI proof check: AI-generated photos are rejected outright
        # (nothing saved, no points); real photos are saved verified.
        photo_status = await enforce_real_photo(
            [saved.display_file for saved in saved_images],
            f"{domain} karma: {title}",
        )

        record = KarmaSubmission(
            user_id=current_user.id,
            domain=domain,
            activity_id=activity_id,
            title=title,
            location=location,
            latitude=latitude,
            longitude=longitude,
            description=description,
            details_json=details,
            evidence_paths=json.dumps(saved_paths),
            status=photo_status,
            karma_points=DOMAIN_POINTS[domain][activity_id],
        )

        db.add(record)
        db.commit()
        db.refresh(record)
        return _row_to_dict(record)

    except FakePhotoError as error:
        db.rollback()
        for saved in saved_images:
            remove_saved_image(saved)
        raise HTTPException(status_code=422, detail=str(error))

    except ImageRejected as error:
        db.rollback()
        for saved in saved_images:
            remove_saved_image(saved)
        raise HTTPException(status_code=400, detail=str(error))

    except Exception:
        db.rollback()
        for saved in saved_images:
            remove_saved_image(saved)
        raise

    finally:
        for upload in evidence:
            await upload.close()
