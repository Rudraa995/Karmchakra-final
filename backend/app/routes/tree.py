import os


from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..auth_models import Registration
from ..database import get_db
from ..models import ImageAsset, TreeSubmission
from ..schemas import TreeResponse
from ..services.image_intake import MAX_FILE_SIZE, ImageRejected, remove_saved_image, save_uploaded_image
from ..services import image_intake
from ..services.image_metadata import extract_image_facts
from ..services.rate_limit import tree_submit_limiter
from ..services.verification import verify_tree_submission
from ..services.photo_verification import FakePhotoError, enforce_real_photo
from .auth import get_current_user


router = APIRouter(
    prefix="/api/trees",
    tags=["Trees"]
)


@router.post("/", response_model=TreeResponse)
async def submit_tree(
    tree_photo: UploadFile = File(...),
    tree_name: str = Form(...),
    location: str = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    description: str = Form(...),
    current_user: Registration = Depends(get_current_user),  # login required
    db: Session = Depends(get_db)
):
    # 0. Slow down spam: limit submissions per user
    tree_submit_limiter.check(f"user:{current_user.id}")

    # 1. Validate tree name
    tree_name = tree_name.strip()

    if len(tree_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Tree name must contain at least 2 characters."
        )

    if len(tree_name) > 100:
        raise HTTPException(
            status_code=400,
            detail="Tree name cannot exceed 100 characters."
        )

    # 2. Validate description
    description = description.strip()

    if len(description) < 10:
        raise HTTPException(
            status_code=400,
            detail="Description must contain at least 10 characters."
        )

    if len(description) > 500:
        raise HTTPException(
            status_code=400,
            detail="Description cannot exceed 500 characters."
        )

    # 3. Validate GPS coordinates
    if not -90 <= latitude <= 90:
        raise HTTPException(
            status_code=400,
            detail="Invalid latitude."
        )

    if not -180 <= longitude <= 180:
        raise HTTPException(
            status_code=400,
            detail="Invalid longitude."
        )

    # 4. Validate location
    location = location.strip()

    if not location:
        raise HTTPException(
            status_code=400,
            detail="Location is required."
        )

    # 5. Read the photo and check its REAL content (not only the file name or header).
    #    On success the private original and the clean display copy are saved.
    # Read at most 10 MB + 1 byte, so a huge upload cannot fill the server memory.
    file_data = await tree_photo.read(MAX_FILE_SIZE + 1)

    try:
        saved = save_uploaded_image(file_data, subfolder="trees")
    except ImageRejected as error:
        raise HTTPException(status_code=400, detail=str(error))

    try:
        # 9. Basic verification
        is_valid = verify_tree_submission(
            tree_name=tree_name,
            latitude=latitude,
            longitude=longitude,
            description=description
        )

        if not is_valid:
            raise HTTPException(
                status_code=400,
                detail="Submission failed verification."
            )

        # AI image verification (all 7 checks).
        from ..services.ai_verification import verify_image
        verification = None
        try:
            verification = await verify_image(
                db=db,
                user_id=current_user.id,
                file_data=file_data,
                saved_image=saved,
                claimed_activity=f"tree plantation of {tree_name}",
                description=description,
                category="prakriti",
            )
        except Exception as error:
            print(f"AI verification failed: {error}")

        if verification is not None and verification.get("reject"):
            remove_saved_image(saved)
            raise HTTPException(status_code=422, detail=verification.get("reject_reason") or "Image rejected.")

        # AI never auto-awards points: status stays "pending" until an administrator approves.
        photo_status = "pending"

        # 10. Create database record
        tree = TreeSubmission(
            user_id=current_user.id,  # who submitted this tree
            tree_name=tree_name,
            location=location,
            latitude=latitude,
            longitude=longitude,
            description=description,
            photo_path=saved.display_url_path,
            status=photo_status
        )

        # 11. Save record to database
        db.add(tree)
        db.flush()                       # gives the tree its id, nothing saved yet

        # 11b. Save facts + fingerprints of the photo (Phase 3). Never blocks the upload.
        facts = extract_image_facts(file_data)
        extra = {"notes": facts.notes if hasattr(facts, "notes") else []}
        if verification is not None:
            extra["verification"] = verification
        import json as _json
        db.add(ImageAsset(
            tree_submission_id=tree.id,
            user_id=current_user.id,
            sha256=facts.sha256,
            dhash=facts.dhash,
            real_format=saved.real_format,
            width=saved.width,
            height=saved.height,
            file_size=len(file_data),
            original_path=os.path.relpath(saved.original_file, image_intake.PRIVATE_UPLOAD_ROOT).replace("\\", "/"),
            display_path=saved.display_url_path,
            exif_present=facts.exif_present,
            exif_make=facts.exif_make,
            exif_model=facts.exif_model,
            exif_software=facts.exif_software,
            exif_datetime=facts.exif_datetime,
            exif_gps_lat=facts.exif_gps_lat,
            exif_gps_lon=facts.exif_gps_lon,
            c2pa_marker=facts.c2pa_marker,
            extra_json=_json.dumps(extra),
        ))
        db.commit()
        db.refresh(tree)

        # 12. Return saved record
        return tree

    except HTTPException:
        remove_saved_image(saved)
        raise

    except Exception:
        db.rollback()
        remove_saved_image(saved)
        raise


@router.get("/", response_model=list[TreeResponse])
def get_tree_submissions(
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trees = (
        db.query(TreeSubmission)
        .filter(TreeSubmission.user_id == current_user.id)
        .order_by(TreeSubmission.id.desc())
        .all()
    )

    return trees