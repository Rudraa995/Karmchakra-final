import json
import os
import re
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from ..database import get_db
from ..services.rate_limit import login_limiter, register_limiter
from ..auth_models import Registration, Login
from ..schemas import (
    RegistrationRequest,
    RegistrationResponse,
    LoginRequest,
    LoginResponse,
    NotificationPreferences,
    NotificationPreferencesUpdate,
    ProfileUpdateRequest,
    ProfileResponse
)
from ..services.image_intake import (
    MAX_FILE_SIZE,
    ImageRejected,
    remove_saved_image,
    save_uploaded_image,
)

load_dotenv()

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
)

if not SECRET_KEY:
    raise ValueError("SECRET_KEY is missing. Add it to your .env file.")

password_hash = PasswordHash.recommended()
security = HTTPBearer()


def create_access_token(user_id: int):
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        user_id = payload.get("sub")

        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token",
                headers={"WWW-Authenticate": "Bearer"}
            )

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = db.query(Registration).filter(
        Registration.id == int(user_id),
        Registration.is_active == True
    ).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return user


def generate_unique_username(db: Session, email: str) -> str:
    """Build a username from the email address when the client does not send one."""
    base = re.sub(r"[^a-z0-9_]", "", email.split("@")[0].lower())[:20]
    if len(base) < 3:
        base = f"user{base}" if base else "user"

    username = base
    suffix = 1
    while db.query(Registration).filter(Registration.username == username).first():
        suffix += 1
        username = f"{base[:20]}_{suffix}"
    return username


@router.post(
    "/register",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(register_limiter)]
)
def register_user(
    data: RegistrationRequest,
    db: Session = Depends(get_db)
):
    email = str(data.email).lower().strip()

    existing_email = db.query(Registration).filter(
        Registration.email == email
    ).first()

    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered"
        )

    if data.username is not None:
        username = data.username.strip()

        existing_username = db.query(Registration).filter(
            Registration.username == username
        ).first()

        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username is already taken"
            )
    else:
        username = generate_unique_username(db, email)

    user = Registration(
        full_name=data.full_name.strip(),
        username=username,
        email=email,
        phone=data.phone,
        password_hash=password_hash.hash(data.password)
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create the account"
        )

    return user


@router.post("/login", response_model=LoginResponse, dependencies=[Depends(login_limiter)])
def login_user(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    email = str(data.email).lower().strip()

    user = db.query(Registration).filter(
        Registration.email == email
    ).first()

    valid_password = (
        user is not None
        and password_hash.verify(data.password, user.password_hash)
        and user.is_active
    )

    login_record = Login(
        user_id=user.id if user else None,
        attempted_email=email,
        success=bool(valid_password)
    )

    db.add(login_record)
    db.commit()

    if not valid_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


@router.get("/me", response_model=ProfileResponse)
def get_my_profile(
    current_user: Registration = Depends(get_current_user)
):
    return current_user


@router.put("/profile", response_model=ProfileResponse)
def update_profile(
    data: ProfileUpdateRequest,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if data.full_name is not None:
        current_user.full_name = data.full_name.strip()

    if data.username is not None:
        username = data.username.strip()

        existing_user = db.query(Registration).filter(
            Registration.username == username,
            Registration.id != current_user.id
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username is already taken"
            )

        current_user.username = username

    if data.email is not None:
        email = str(data.email).lower().strip()
        existing_email = db.query(Registration).filter(
            Registration.email == email,
            Registration.id != current_user.id
        ).first()

        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already registered"
            )

        current_user.email = email

    if data.phone is not None:
        current_user.phone = data.phone

    if data.bio is not None:
        current_user.bio = data.bio.strip() or None

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update the profile"
        )

    return current_user


@router.post("/avatar", response_model=ProfileResponse)
async def upload_avatar(
    avatar: UploadFile = File(...),
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload/replace the profile photo. The image goes through the same
    safety pipeline as karma proof photos (real-format check, EXIF-stripped
    display copy under /uploads/avatars/)."""
    file_data = await avatar.read(MAX_FILE_SIZE + 1)

    try:
        saved = save_uploaded_image(file_data, subfolder="avatars")
    except ImageRejected as error:
        raise HTTPException(status_code=400, detail=str(error))

    try:
        current_user.avatar_path = saved.display_url_path
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        remove_saved_image(saved)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save the profile photo",
        )

    return current_user


PREFERENCE_DEFAULTS = {
    "emailUpdates": True,
    "verificationAlerts": True,
    "weeklySummary": False,
}


def _stored_preferences(user: Registration) -> dict:
    prefs = dict(PREFERENCE_DEFAULTS)
    if user.notification_prefs:
        try:
            stored = json.loads(user.notification_prefs)
            if isinstance(stored, dict):
                for key in prefs:
                    if isinstance(stored.get(key), bool):
                        prefs[key] = stored[key]
        except (TypeError, ValueError):
            pass
    return prefs


@router.get("/preferences", response_model=NotificationPreferences)
def get_preferences(
    current_user: Registration = Depends(get_current_user),
):
    return _stored_preferences(current_user)


@router.put("/preferences", response_model=NotificationPreferences)
def update_preferences(
    data: NotificationPreferencesUpdate,
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = _stored_preferences(current_user)
    for key in PREFERENCE_DEFAULTS:
        value = getattr(data, key)
        if value is not None:
            prefs[key] = value

    current_user.notification_prefs = json.dumps(prefs)
    db.commit()
    return prefs