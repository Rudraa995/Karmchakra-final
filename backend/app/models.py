import json
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    Boolean,
    ForeignKey,
    CheckConstraint
)

from .database import Base
from . import auth_models  # noqa: F401  (makes sure the "registrations" table exists for the foreign key)


class TreeSubmission(Base):
    __tablename__ = "tree_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    tree_name = Column(String(100), nullable=False)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    description = Column(Text, nullable=False)
    photo_path = Column(String(500), nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "latitude >= -90 AND latitude <= 90",
            name="valid_latitude"
        ),
        CheckConstraint(
            "longitude >= -180 AND longitude <= 180",
            name="valid_longitude"
        ),
        CheckConstraint(
            "char_length(description) <= 500",
            name="description_max_length"
        ),
    )


class EmergencyReport(Base):
    __tablename__ = "emergency_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    incident_type = Column(String(100), nullable=False)
    photo_path = Column(String(500), nullable=False)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    description = Column(Text, nullable=False)
    status = Column(String(50), nullable=False, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="emergency_valid_latitude"
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="emergency_valid_longitude"
        ),
        CheckConstraint(
            "char_length(description) <= 500",
            name="emergency_description_max_length"
        ),
    )


class FeedAnimalSubmission(Base):
    __tablename__ = "feed_animal_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    evidence_paths = Column(Text, nullable=False)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    animal_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    karma_points = Column(Integer, nullable=False, default=10)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="feed_valid_latitude"
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="feed_valid_longitude"
        ),
        CheckConstraint(
            "karma_points >= 0",
            name="feed_valid_karma"
        ),
    )


class RescueReport(Base):
    __tablename__ = "rescue_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    photo_path = Column(String(500), nullable=False)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    description = Column(Text, nullable=False)
    priority = Column(String(20), nullable=False, default="normal")
    status = Column(String(30), nullable=False, default="pending")
    karma_points = Column(Integer, nullable=False, default=10)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="rescue_valid_latitude"
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="rescue_valid_longitude"
        ),
        CheckConstraint(
            "priority IN ('normal', 'emergency')",
            name="rescue_valid_priority"
        ),
        CheckConstraint(
            "karma_points >= 0",
            name="rescue_valid_karma"
        ),
    )


class AdoptionHelpSubmission(Base):
    __tablename__ = "adoption_help_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    photo_path = Column(String(500), nullable=False)
    animal_name = Column(String(100), nullable=False)
    animal_type = Column(String(100), nullable=False)
    age = Column(String(50), nullable=True)
    gender = Column(String(30), nullable=True)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    details = Column(Text, nullable=False)
    contact = Column(String(150), nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    karma_points = Column(Integer, nullable=False, default=20)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="adoption_valid_latitude"
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="adoption_valid_longitude"
        ),
        CheckConstraint(
            "karma_points >= 0",
            name="adoption_valid_karma"
        ),
    )


class ImageAsset(Base):
    """Facts and fingerprints of one uploaded photo (Phase 3). One row per tree submission."""
    __tablename__ = "image_assets"

    id = Column(Integer, primary_key=True, index=True)
    tree_submission_id = Column(
        Integer,
        ForeignKey("tree_submissions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True
    )
    user_id = Column(Integer, ForeignKey("registrations.id", ondelete="SET NULL"), nullable=True, index=True)

    sha256 = Column(String(64), nullable=False, index=True)
    dhash = Column(String(16), nullable=True, index=True)
    real_format = Column(String(10), nullable=False)
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    file_size = Column(Integer, nullable=False)
    original_path = Column(String(500), nullable=False)   # relative to private_uploads
    display_path = Column(String(500), nullable=False)    # public URL path

    exif_present = Column(Boolean, nullable=False, default=False)
    exif_make = Column(String(100), nullable=True)
    exif_model = Column(String(100), nullable=True)
    exif_software = Column(String(100), nullable=True)
    exif_datetime = Column(String(100), nullable=True)
    exif_gps_lat = Column(Float, nullable=True)
    exif_gps_lon = Column(Float, nullable=True)
    c2pa_marker = Column(Boolean, nullable=False, default=False)
    extra_json = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class KarmaSubmission(Base):
    """A generic karma action for the activity dashboards (Arogya, Samaj,
    Suraksha, Vidya, Seva). Points are decided on the server from the
    domain/activity pair, never from the client."""

    __tablename__ = "karma_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    domain = Column(String(30), nullable=False, index=True)
    activity_id = Column(String(80), nullable=False)
    title = Column(String(150), nullable=False)
    location = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    description = Column(Text, nullable=False)
    details_json = Column(Text, nullable=True)
    evidence_paths = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="pending")
    karma_points = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "karma_points >= 0",
            name="karma_submission_valid_karma"
        ),
        CheckConstraint(
            "char_length(description) <= 1000",
            name="karma_submission_description_length"
        ),
    )
