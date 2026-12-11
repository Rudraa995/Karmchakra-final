from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..catalog_models import (
    CompetitionRow,
    KarmaActivityRow,
    KarmaDomainRow,
    RewardTierRow,
)
from ..database import get_db

router = APIRouter(tags=["Catalog"])

TREE_POINTS = 10
# Commonly cited sequestration for a planted tree; used only for the
# public CO2 figure (0.021 tonnes per tree).
CO2_PER_TREE_T = 0.021


@router.get("/api/catalog/domains")
def list_domains(db: Session = Depends(get_db)):
    """The single seam for domain + activity display data."""
    domains = (
        db.query(KarmaDomainRow).order_by(KarmaDomainRow.sort_order).all()
    )
    activities = (
        db.query(KarmaActivityRow)
        .order_by(KarmaActivityRow.domain_slug, KarmaActivityRow.sort_order)
        .all()
    )
    by_domain: dict[str, list[dict]] = {}
    for activity in activities:
        by_domain.setdefault(activity.domain_slug, []).append(
            {
                "id": activity.activity_key,
                "name": activity.name,
                "title": activity.title,
                "description": activity.description,
                "points": activity.points,
                "icon": activity.icon,
            }
        )

    return [
        {
            "id": domain.slug,
            "slug": domain.slug,
            "name": domain.name,
            "subtitle": domain.subtitle,
            "description": domain.description,
            "action": domain.action,
            "points": domain.points,
            "icon": domain.icon,
            "tone": domain.tone,
            "activities": by_domain.get(domain.slug, []),
        }
        for domain in domains
    ]


@router.get("/api/catalog/rewards")
def list_rewards(db: Session = Depends(get_db)):
    rows = (
        db.query(RewardTierRow).order_by(RewardTierRow.trees_required).all()
    )
    return [
        {
            "trees_required": row.trees_required,
            "title": row.title,
            "description": row.description,
            "icon": row.icon,
        }
        for row in rows
    ]


@router.get("/api/catalog/competitions")
def list_competitions(db: Session = Depends(get_db)):
    rows = db.query(CompetitionRow).order_by(CompetitionRow.id).all()
    return [
        {
            "title": row.title,
            "college": row.college,
            "date": row.starts_on,
            "reward": row.reward_text,
            "icon": row.icon,
        }
        for row in rows
    ]


# One round-trip: every count the public pages show, computed from the
# real submission tables instead of frontend constants.
STATS_SQL = text(
    """
    SELECT
      (SELECT COUNT(*) FROM tree_submissions) AS trees,
      (SELECT COUNT(*) FROM feed_animal_submissions) AS meals,
      (SELECT COUNT(*) FROM feed_animal_submissions)
        + (SELECT COUNT(*) FROM rescue_reports)
        + (SELECT COUNT(*) FROM adoption_help_submissions) AS animals_helped,
      (SELECT COUNT(*) FROM karma_submissions WHERE domain = 'vidya') AS hours_taught,
      (SELECT COUNT(*) FROM tree_submissions)
        + (SELECT COUNT(*) FROM feed_animal_submissions)
        + (SELECT COUNT(*) FROM rescue_reports)
        + (SELECT COUNT(*) FROM adoption_help_submissions)
        + (SELECT COUNT(*) FROM karma_submissions) AS total_actions,
      (SELECT COUNT(*) FROM tree_submissions WHERE lower(status) LIKE '%verif%')
        + (SELECT COUNT(*) FROM feed_animal_submissions WHERE lower(status) LIKE '%verif%')
        + (SELECT COUNT(*) FROM rescue_reports WHERE lower(status) LIKE '%verif%')
        + (SELECT COUNT(*) FROM adoption_help_submissions WHERE lower(status) LIKE '%verif%')
        + (SELECT COUNT(*) FROM karma_submissions WHERE lower(status) LIKE '%verif%') AS verified,
      (SELECT COUNT(*) * :tree_points FROM tree_submissions WHERE lower(status) LIKE '%verif%')
        + COALESCE((SELECT SUM(karma_points) FROM feed_animal_submissions WHERE lower(status) LIKE '%verif%'), 0)
        + COALESCE((SELECT SUM(karma_points) FROM rescue_reports WHERE lower(status) LIKE '%verif%'), 0)
        + COALESCE((SELECT SUM(karma_points) FROM adoption_help_submissions WHERE lower(status) LIKE '%verif%'), 0)
        + COALESCE((SELECT SUM(karma_points) FROM karma_submissions WHERE lower(status) LIKE '%verif%'), 0) AS total_mudra
    """
)


@router.get("/api/public/stats")
def public_stats(db: Session = Depends(get_db)):
    row = db.execute(STATS_SQL, {"tree_points": TREE_POINTS}).mappings().first()
    trees = int(row["trees"] or 0)
    return {
        "karmas_verified": int(row["verified"] or 0),
        "total_actions": int(row["total_actions"] or 0),
        "total_mudra": int(row["total_mudra"] or 0),
        "trees_planted": trees,
        "meals_served": int(row["meals"] or 0),
        "animals_helped": int(row["animals_helped"] or 0),
        "hours_taught": int(row["hours_taught"] or 0),
        "co2_offset_t": round(trees * CO2_PER_TREE_T, 1),
    }
