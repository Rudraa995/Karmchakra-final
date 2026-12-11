from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class TreeResponse(BaseModel):
    id: int
    tree_name: str
    location: str
    latitude: float
    longitude: float
    description: str
    photo_path: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FeedAnimalResponse(BaseModel):
    id: int
    evidence_paths: list[str]
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    animal_type: str
    description: str
    status: str
    karma_points: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RescueResponse(BaseModel):
    id: int
    photo_path: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: str
    priority: str
    status: str
    karma_points: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdoptionResponse(BaseModel):
    id: int
    photo_path: str
    animal_name: str
    animal_type: str
    age: Optional[str] = None
    gender: Optional[str] = None
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    details: str
    contact: str
    status: str
    karma_points: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AnimalHistoryItem(BaseModel):
    id: int
    activity_type: str
    title: str
    date: datetime
    location: str
    details: str
    status: str
    karma_points: int
    evidence_paths: list[str] = []


class AnimalHistoryResponse(BaseModel):
    total_karma_points: int
    feed_count: int
    rescue_count: int
    adoption_count: int
    records: list[AnimalHistoryItem]


PHONE_PATTERN = r"^[6-9]\d{9}$"


class _EmptyToNone:
    """Validator mixin behaviour: blank strings from forms mean 'not provided'."""

    @field_validator("phone", mode="before")
    @classmethod
    def _blank_phone_is_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value


class RegistrationRequest(_EmptyToNone, BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    username: Optional[str] = Field(default=None, min_length=3, max_length=80)
    email: EmailStr
    phone: Optional[str] = Field(default=None, pattern=PHONE_PATTERN)
    password: str = Field(min_length=8, max_length=128)


class RegistrationResponse(BaseModel):
    id: int
    full_name: str
    username: str
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: RegistrationResponse


class ProfileUpdateRequest(_EmptyToNone, BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    username: Optional[str] = Field(default=None, min_length=3, max_length=80)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, pattern=PHONE_PATTERN)
    bio: Optional[str] = Field(default=None, max_length=160)


class ProfileResponse(BaseModel):
    id: int
    full_name: str
    username: str
    email: EmailStr
    phone: Optional[str] = None
    bio: Optional[str] = None
    avatar_path: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationPreferences(BaseModel):
    emailUpdates: bool = True
    verificationAlerts: bool = True
    weeklySummary: bool = False


class NotificationPreferencesUpdate(NotificationPreferences):
    emailUpdates: Optional[bool] = None
    verificationAlerts: Optional[bool] = None
    weeklySummary: Optional[bool] = None