export type KarmaDomain = {
  id: string;
  name: string;
  subtitle: string;
  action: string;
  points: number;
  icon: string;
  tone: string;
  description: string;
};

export const KARMA_DOMAINS: KarmaDomain[] = [
  {
    id: "prakriti",
    name: "Prakriti Karma",
    subtitle: "Karma for Nature",
    action: "Tree Plantation Drive",
    points: 100,
    icon: "🌱",
    tone: "green",
    description:
      "Prakriti Karma honors every action taken to protect, restore or nurture the natural world — from planting trees to reducing waste in daily life.",
  },
  {
    id: "jeeva",
    name: "Jeeva Karma",
    subtitle: "Karma for All Living Beings",
    action: "Street Animal Care",
    points: 90,
    icon: "🐾",
    tone: "teal",
    description:
      "Jeeva Karma recognizes compassion shown to animals and all living creatures who share our world.",
  },
  {
    id: "suraksha",
    name: "Suraksha Karma",
    subtitle: "Karma of Protection",
    action: "Community Safety Watch",
    points: 110,
    icon: "🛡️",
    tone: "blue",
    description:
      "Suraksha Karma is earned by keeping others safe — from neighbourhood watch efforts to speaking up against harm.",
  },
  {
    id: "samaj",
    name: "Samaj Karma",
    subtitle: "Karma for Society",
    action: "Clean Public Space",
    points: 80,
    icon: "🏛️",
    tone: "purple",
    description:
      "Samaj Karma rewards contributions to shared public life — clean spaces, civic participation, and community upkeep.",
  },
  {
    id: "arogya",
    name: "Arogya Karma",
    subtitle: "Karma of Health & Life",
    action: "Blood Donation",
    points: 150,
    icon: "❤️",
    tone: "rose",
    description:
      "Arogya Karma honors actions that protect health and save lives, from blood donation to caring for the sick.",
  },
  {
    id: "vidya",
    name: "Vidya Karma",
    subtitle: "Karma of Knowledge",
    action: "Teach an Underprivileged Child",
    points: 130,
    icon: "📚",
    tone: "indigo",
    description:
      "Vidya Karma celebrates the sharing of knowledge — teaching, mentoring, and opening doors through education.",
  },
];

export const COLLECTIVE_IMPACT = [
  { icon: "🌳", value: 126, suffix: "", label: "Trees Planted" },
  { icon: "🍲", value: 480, suffix: "", label: "Meals Served" },
  { icon: "🐕", value: 62, suffix: "", label: "Animals Helped" },
  { icon: "📖", value: 104, suffix: "", label: "Hours Taught" },
  { icon: "🌍", value: 2.4, suffix: " t", label: "CO₂ Offset" },
  { icon: "✨", value: 1320, suffix: "", label: "Lives Touched" },
];

export function getKarmaDomain(id: string | undefined | null): KarmaDomain | undefined {
  return KARMA_DOMAINS.find((domain) => domain.id === id);
}

export function karmaLogHref(id: string): string {
  return `/karmas/${id}/log`;
}
