"""Seed data for the karma catalog.

This is the single place that defines domains, activities, reward tiers
and competitions. Rows are upserted by their natural key, so re-running
the seed (every startup) is safe and updating a value here updates the
database. The frontend previously duplicated all of this as constants.
"""

from sqlalchemy.orm import Session

from .catalog_models import (
    CompetitionRow,
    KarmaActivityRow,
    KarmaDomainRow,
    RewardTierRow,
)

DOMAINS = [
    {
        "slug": "prakriti",
        "name": "Prakriti Karma",
        "subtitle": "Karma for Nature",
        "action": "Tree Plantation Drive",
        "points": 100,
        "icon": "sprout",
        "tone": "green",
        "description": "Prakriti Karma honors every action taken to protect, restore or nurture the natural world — from planting trees to reducing waste in daily life.",
        "sort_order": 1,
    },
    {
        "slug": "jeeva",
        "name": "Jeeva Karma",
        "subtitle": "Karma for All Living Beings",
        "action": "Street Animal Care",
        "points": 90,
        "icon": "paw",
        "tone": "teal",
        "description": "Jeeva Karma recognizes compassion shown to animals and all living creatures who share our world.",
        "sort_order": 2,
    },
    {
        "slug": "suraksha",
        "name": "Suraksha Karma",
        "subtitle": "Karma of Protection",
        "action": "Community Safety Watch",
        "points": 110,
        "icon": "shield",
        "tone": "blue",
        "description": "Suraksha Karma is earned by keeping others safe — from neighbourhood watch efforts to speaking up against harm.",
        "sort_order": 3,
    },
    {
        "slug": "samaj",
        "name": "Samaj Karma",
        "subtitle": "Karma for Society",
        "action": "Clean Public Space",
        "points": 80,
        "icon": "landmark",
        "tone": "purple",
        "description": "Samaj Karma rewards contributions to shared public life — clean spaces, civic participation, and community upkeep.",
        "sort_order": 4,
    },
    {
        "slug": "arogya",
        "name": "Arogya Karma",
        "subtitle": "Karma of Health & Life",
        "action": "Blood Donation",
        "points": 150,
        "icon": "heart-pulse",
        "tone": "rose",
        "description": "Arogya Karma honors actions that protect health and save lives, from blood donation to caring for the sick.",
        "sort_order": 5,
    },
    {
        "slug": "vidya",
        "name": "Vidya Karma",
        "subtitle": "Karma of Knowledge",
        "action": "Teach an Underprivileged Child",
        "points": 130,
        "icon": "book-open",
        "tone": "indigo",
        "description": "Vidya Karma celebrates the sharing of knowledge — teaching, mentoring, and opening doors through education.",
        "sort_order": 6,
    },
]

# (domain_slug, activity_key, name, title, description, points, icon)
ACTIVITIES = [
    ("arogya", "health-awareness", "Health Awareness Drive", "Health Awareness Drive", "Spread awareness about health, vaccination and wellbeing.", 80, "stethoscope"),
    ("arogya", "fitness-session", "Fitness Session", "Fitness Session", "Attend or organise fitness sessions like yoga, sports or gym.", 60, "lotus"),
    ("arogya", "blood-donation", "Blood Donation", "Blood Donation", "Donate blood and help save lives.", 150, "droplet"),
    ("arogya", "health-camp", "Health Camp", "Health Camp Organising", "Organise health camps for dental, mental, eye or other checkups.", 130, "hospital"),
    ("samaj", "volunteering-ngo", "Volunteering NGO", "Volunteering NGO", "Volunteer with an NGO and contribute to their mission.", 90, "handshake"),
    ("samaj", "awareness-program", "Awareness Program", "Awareness Program", "Attend or organise programs on safety, mental health, education and more.", 70, "megaphone"),
    ("samaj", "disaster-support", "Disaster Support", "Natural Disaster Support", "Help with relief work after floods, fires or other disasters.", 150, "life-buoy"),
    ("samaj", "community-service", "Community Service", "Community Service", "Clean roads, rivers, lakes and other public spaces.", 80, "broom"),
    ("suraksha", "women-safety", "Women Safety", "Women Safety Support", "Help create a safer environment for women around you.", 100, "shield"),
    ("suraksha", "scam-reporting", "Scam Reporting", "Scam Reporting", "Report scams and fraud attempts to protect others.", 70, "ban"),
    ("suraksha", "fake-news-reporting", "Fake News Reporting", "Fake News Reporting", "Flag misinformation and rumors spreading on social media.", 60, "newspaper"),
    ("suraksha", "life-saving", "Life Saving Support", "Life Saving Support", "Help save lives during accidents and emergencies.", 150, "ambulance"),
    ("vidya", "career-counselling", "Career Counselling", "Career Counselling", "Organise or support career guidance sessions for students.", 100, "compass"),
    ("vidya", "digital-literacy", "Digital Literacy", "Digital Literacy", "Teach digital and cyber safety skills to those who need them.", 80, "laptop"),
    ("vidya", "financial-literacy", "Financial Literacy", "Financial Literacy", "Help others understand savings, budgeting and basic finance.", 80, "coins"),
    ("vidya", "teach-children", "Teach Children", "Teaching Underprivileged Children", "Teach or mentor underprivileged children in various subjects.", 90, "book-open"),
    ("seva", "feed-hungry", "Feed the Hungry", "Feed the Hungry", "Distribute meals to people in need.", 80, "utensils"),
    ("seva", "donate-essentials", "Donate Essentials", "Donate Essentials", "Give old clothes, blankets or books to those who need them.", 60, "shirt"),
    ("seva", "elderly-care", "Elderly Care Visit", "Elderly Care Visit", "Spend time helping or caring for elderly people.", 90, "elderly"),
    ("seva", "teach-support", "Community Teaching", "Community Teaching Support", "Teach or mentor underprivileged children or adults.", 70, "book-open"),
    ("prakriti", "plant-tree", "Plant Tree", "Plant Tree", "Plant a sapling and care for it.", 10, "sprout"),
    ("jeeva", "feed-animal", "Feed an Animal", "Feed an Animal", "Feed a stray animal or bird.", 10, "dog"),
    ("jeeva", "rescue-report", "Rescue & Report", "Rescue & Report", "Report an injured or trapped animal.", 10, "ambulance"),
    ("jeeva", "adopt-help", "Adopt / Help a Stray", "Adopt / Help a Stray", "Help a stray find a safe home.", 20, "house"),
]

REWARDS = [
    (10, "10 Trees Planted", "10% discount on selected eco-friendly products.", "sprout"),
    (20, "20 Trees Planted", "Unlock a 15% eco-store discount.", "tree"),
    (30, "30 Trees Planted", "Unlock your exclusive Karma badge.", "trophy"),
    (40, "40 Trees Planted", "Unlock a silver Karma badge.", "trophy"),
    (50, "50 Trees Planted", "Unlock a gold Karma badge.", "trophy"),
    (100, "100 Trees Planted", "Unlock the Eco Champion title.", "crown"),
]

COMPETITIONS = [
    ("Green Campus Challenge", "SCET", "20 Oct 2026", "₹10,000 Eco Grant", "sprout"),
    ("Tree Plantation Drive", "SVNIT", "25 Oct 2026", "Eco Champion Badge", "tree"),
    ("Clean Campus Mission", "PDEU", "30 Oct 2026", "₹7,500 Sustainability Grant", "recycle"),
    ("Water Conservation Challenge", "NIT Surat", "5 Nov 2026", "Eco Store Vouchers", "droplet"),
]


def _upsert(db: Session, model, key_field: str, values: dict):
    key_value = values[key_field]
    row = db.query(model).filter(getattr(model, key_field) == key_value).first()
    if row is None:
        row = model(**values)
        db.add(row)
    else:
        for field, value in values.items():
            setattr(row, field, value)
    return row


def seed_catalog(db: Session) -> None:
    for domain in DOMAINS:
        _upsert(db, KarmaDomainRow, "slug", domain)

    counters: dict[str, int] = {}
    for slug, key, name, title, description, points, icon in ACTIVITIES:
        counters[slug] = counters.get(slug, 0) + 1
        _upsert(
            db,
            KarmaActivityRow,
            "activity_key",
            {
                "domain_slug": slug,
                "activity_key": key,
                "name": name,
                "title": title,
                "description": description,
                "points": points,
                "icon": icon,
                "sort_order": counters[slug],
            },
        )

    for trees_required, title, description, icon in REWARDS:
        _upsert(
            db,
            RewardTierRow,
            "trees_required",
            {
                "trees_required": trees_required,
                "title": title,
                "description": description,
                "icon": icon,
            },
        )

    for title, college, starts_on, reward_text, icon in COMPETITIONS:
        _upsert(
            db,
            CompetitionRow,
            "title",
            {
                "title": title,
                "college": college,
                "starts_on": starts_on,
                "reward_text": reward_text,
                "icon": icon,
            },
        )

    db.commit()
