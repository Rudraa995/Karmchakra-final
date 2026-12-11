from sqlalchemy import Column, Integer, String, Text

from .database import Base


class KarmaDomainRow(Base):
    """One row per karma domain (prakriti, jeeva, ...)."""

    __tablename__ = "karma_domains"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    subtitle = Column(String, default="")
    description = Column(Text, default="")
    action = Column(String, default="")
    points = Column(Integer, default=0)
    icon = Column(String, default="sprout")
    tone = Column(String, default="gold")
    sort_order = Column(Integer, default=0)


class KarmaActivityRow(Base):
    """One row per loggable activity inside a domain."""

    __tablename__ = "karma_activities"

    id = Column(Integer, primary_key=True, index=True)
    domain_slug = Column(String, nullable=False, index=True)
    activity_key = Column(String, nullable=False, index=True)
    name = Column(String, nullable=False)
    title = Column(String, default="")
    description = Column(Text, default="")
    points = Column(Integer, default=0)
    icon = Column(String, default="sprout")
    sort_order = Column(Integer, default=0)


class RewardTierRow(Base):
    __tablename__ = "reward_tiers"

    id = Column(Integer, primary_key=True, index=True)
    trees_required = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    icon = Column(String, default="sprout")


class CompetitionRow(Base):
    __tablename__ = "competitions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    college = Column(String, default="")
    starts_on = Column(String, default="")
    reward_text = Column(String, default="")
    icon = Column(String, default="sprout")
