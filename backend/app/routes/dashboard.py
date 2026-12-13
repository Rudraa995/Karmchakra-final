from collections import defaultdict
from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth_models import Registration
from ..database import get_db
from .auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

TREE_POINTS = 10
DASHBOARD_DOMAINS = ["prakriti", "jeeva", "suraksha", "samaj", "arogya", "vidya"]
LEVEL_SIZE = 1000

# One round-trip to Supabase for every karma source of the logged-in user.
# Points are awarded ONLY for AI-verified submissions: pending/unverified
# rows contribute 0 Mudra everywhere (summary, score, public stats).
ACTIONS_SQL = text(
    """
    SELECT 'tree-' || t.id AS id,
           'prakriti' AS domain,
           'Planted ' || t.tree_name AS title,
           t.created_at AS created_at,
           CASE WHEN lower(t.status) IN ('approved','completed') THEN :tree_points ELSE 0 END AS mudra,
           t.status AS status,
           t.location AS detail
    FROM tree_submissions t
    WHERE t.user_id = :uid

    UNION ALL

    SELECT 'emergency-' || e.id,
           'prakriti',
           'Reported ' || e.incident_type,
           e.created_at,
           0,
           e.status,
           e.location
    FROM emergency_reports e
    WHERE e.user_id = :uid

    UNION ALL

    SELECT 'feed-' || f.id,
           'jeeva',
           'Fed a ' || f.animal_type,
           f.created_at,
           CASE WHEN lower(f.status) IN ('approved','completed') THEN f.karma_points ELSE 0 END,
           f.status,
           f.location
    FROM feed_animal_submissions f
    WHERE f.user_id = :uid

    UNION ALL

    SELECT 'rescue-' || r.id,
           'jeeva',
           'Rescue & Report',
           r.created_at,
           CASE WHEN lower(r.status) IN ('approved','completed') THEN r.karma_points ELSE 0 END,
           r.status,
           r.location
    FROM rescue_reports r
    WHERE r.user_id = :uid

    UNION ALL

    SELECT 'adopt-' || a.id,
           'jeeva',
           'Adoption help: ' || a.animal_name,
           a.created_at,
           CASE WHEN lower(a.status) IN ('approved','completed') THEN a.karma_points ELSE 0 END,
           a.status,
           a.location
    FROM adoption_help_submissions a
    WHERE a.user_id = :uid

    UNION ALL

    SELECT 'karma-' || k.id,
           k.domain,
           k.title,
           k.created_at,
           CASE WHEN lower(k.status) IN ('approved','completed') THEN k.karma_points ELSE 0 END,
           k.status,
           k.location
    FROM karma_submissions k
    WHERE k.user_id = :uid

    ORDER BY created_at DESC
    """
)


def _normalize_status(value: Optional[str]) -> str:
    status = str(value or "pending").lower()
    if status in {"verified", "approved", "completed"} or "verif" in status:
        return "verified"
    if status in {"rejected", "failed"} or "reject" in status:
        return "rejected"
    return "pending"


def _verification_counts(actions: list[dict]) -> dict[str, int]:
    counts = {"verified": 0, "pending": 0, "rejected": 0}
    for action in actions:
        counts[action["status"]] += 1
    return counts


def _build_series(actions: list[dict], days: int) -> list[dict]:
    today = date.today()
    start = today - timedelta(days=days - 1)
    mudra_by_day: dict[date, int] = defaultdict(int)
    count_by_day: dict[date, int] = defaultdict(int)

    for action in actions:
        try:
            day = datetime.fromisoformat(action["date"]).date()
        except ValueError:
            continue
        if start <= day <= today:
            mudra_by_day[day] += action["mudra"]
            count_by_day[day] += 1

    return [
        {
            "label": (start + timedelta(days=index)).strftime("%d %b"),
            "mudra": mudra_by_day[start + timedelta(days=index)],
            "actions": count_by_day[start + timedelta(days=index)],
        }
        for index in range(days)
    ]


def _build_monthly(actions: list[dict]) -> list[dict]:
    today = date.today()
    months = []

    for offset in range(5, -1, -1):
        year = today.year
        month = today.month - offset
        while month <= 0:
            month += 12
            year -= 1

        verified = 0
        pending = 0

        for action in actions:
            try:
                day = datetime.fromisoformat(action["date"]).date()
            except ValueError:
                continue
            if day.year == year and day.month == month:
                if action["status"] == "verified":
                    verified += 1
                elif action["status"] == "pending":
                    pending += 1

        months.append(
            {
                "month": date(year, month, 1).strftime("%b"),
                "verified": verified,
                "pending": pending,
            }
        )

    return months


SCORE_SQL = text(
    """
    SELECT
        COALESCE((SELECT COUNT(*) * :tree_points FROM tree_submissions WHERE user_id = :uid AND lower(status) IN ('approved','completed')), 0)
      + COALESCE((SELECT SUM(karma_points) FROM feed_animal_submissions WHERE user_id = :uid AND lower(status) IN ('approved','completed')), 0)
      + COALESCE((SELECT SUM(karma_points) FROM rescue_reports WHERE user_id = :uid AND lower(status) IN ('approved','completed')), 0)
      + COALESCE((SELECT SUM(karma_points) FROM adoption_help_submissions WHERE user_id = :uid AND lower(status) IN ('approved','completed')), 0)
      + COALESCE((SELECT SUM(karma_points) FROM karma_submissions WHERE user_id = :uid AND lower(status) IN ('approved','completed')), 0)
    """
)


@router.get("/score")
def get_dashboard_score(
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total = db.execute(
        SCORE_SQL,
        {"uid": current_user.id, "tree_points": TREE_POINTS},
    ).scalar() or 0
    total = int(total)
    return {
        "total_mudra": total,
        "level": total // LEVEL_SIZE + 1,
        "level_title": "Karma Yogi",
    }


@router.get("/summary")
def get_dashboard_summary(
    current_user: Registration = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        ACTIONS_SQL,
        {"uid": current_user.id, "tree_points": TREE_POINTS},
    ).mappings().all()

    def _to_iso(value):
        if hasattr(value, "isoformat"):
            return value.isoformat()
        return str(value)

    actions = [
        {
            "id": row["id"],
            "domain": row["domain"],
            "title": row["title"],
            "date": _to_iso(row["created_at"]),
            "mudra": int(row["mudra"] or 0),
            "status": _normalize_status(row["status"]),
            "detail": row["detail"] or "",
        }
        for row in rows
    ]

    actions.sort(key=lambda item: item["date"], reverse=True)

    total_mudra = sum(action["mudra"] for action in actions)
    total_actions = len(actions)
    verification = _verification_counts(actions)

    now = datetime.utcnow()
    actions_this_month = 0
    for action in actions:
        when = datetime.fromisoformat(action["date"])
        if when.year == now.year and when.month == now.month:
            actions_this_month += 1

    domain_actions: dict[str, list[dict]] = {}
    domains = []

    for slug in DASHBOARD_DOMAINS:
        items = [action for action in actions if action["domain"] == slug]
        domain_actions[slug] = items[:10]
        counts = _verification_counts(items)
        mudra = sum(item["mudra"] for item in items)
        domains.append(
            {
                "slug": slug,
                "actions": len(items),
                "mudra": mudra,
                "verified": counts["verified"],
                "pending": counts["pending"],
                "rejected": counts["rejected"],
                "updated_at": items[0]["date"] if items else None,
                "completion": min(100, round((mudra / LEVEL_SIZE) * 100)) if mudra else 0,
            }
        )

    return {
        "total_mudra": total_mudra,
        "level": total_mudra // LEVEL_SIZE + 1,
        "level_title": "Karma Yogi",
        "total_actions": total_actions,
        "progress": round((total_mudra % LEVEL_SIZE) / 10, 1),
        "actions_this_month": actions_this_month,
        "verification": verification,
        "domains": domains,
        "recent": actions[:12],
        "domain_actions": domain_actions,
        "series": {
            "7": _build_series(actions, 7),
            "30": _build_series(actions, 30),
            "90": _build_series(actions, 90),
        },
        "domain_series": {
            slug: {
                "7": _build_series(domain_actions[slug], 7),
                "30": _build_series(domain_actions[slug], 30),
                "90": _build_series(domain_actions[slug], 90),
            }
            for slug in DASHBOARD_DOMAINS
        },
        "monthly": _build_monthly(actions),
    }
