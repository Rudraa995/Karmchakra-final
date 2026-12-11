import {
  Ambulance,
  Ban,
  BookOpen,
  Brush,
  Coins,
  Compass,
  Crown,
  Dog,
  Droplet,
  Droplets,
  Flame,
  Flower2,
  Gift,
  Globe,
  GraduationCap,
  Handshake,
  HeartHandshake,
  HeartPulse,
  Hospital,
  House,
  Landmark,
  Laptop,
  LifeBuoy,
  Megaphone,
  Newspaper,
  PawPrint,
  Recycle,
  School,
  ScrollText,
  Shirt,
  ShieldCheck,
  Siren,
  Sprout,
  Stethoscope,
  TreePine,
  TriangleAlert,
  Trophy,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/**
 * Single line-icon set for karma domains, log sections and impact stats.
 * The data layer stores short keys ("sprout", "paw", ...); this component
 * is the only place that knows which Lucide glyph each key means.
 */
const ICONS: Record<string, LucideIcon> = {
  // Karma domains
  sprout: Sprout,
  paw: PawPrint,
  shield: ShieldCheck,
  landmark: Landmark,
  "heart-pulse": HeartPulse,
  "book-open": BookOpen,
  // Collective impact stats
  "tree-pine": TreePine,
  utensils: UtensilsCrossed,
  dog: Dog,
  "graduation-cap": GraduationCap,
  globe: Globe,
  "heart-handshake": HeartHandshake,
  // Karma-log section icons
  ambulance: Ambulance,
  house: House,
  scroll: ScrollText,
  tree: TreePine,
  flame: Flame,
  warning: TriangleAlert,
  siren: Siren,
  droplet: Droplet,
  droplets: Droplets,
  gift: Gift,
  trophy: Trophy,
  crown: Crown,
  recycle: Recycle,
  school: School,
  // Activity icons (generic karma log pages)
  stethoscope: Stethoscope,
  lotus: Flower2,
  hospital: Hospital,
  handshake: Handshake,
  megaphone: Megaphone,
  "life-buoy": LifeBuoy,
  broom: Brush,
  ban: Ban,
  newspaper: Newspaper,
  compass: Compass,
  laptop: Laptop,
  coins: Coins,
  shirt: Shirt,
  elderly: HeartHandshake,
};

type KarmaIconProps = {
  icon: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
};

export default function KarmaIcon({ icon, size = 18, className, strokeWidth = 1.75 }: KarmaIconProps) {
  const Glyph = ICONS[icon] ?? Sprout;
  return <Glyph size={size} className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
