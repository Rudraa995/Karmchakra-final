"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useKarmaDomains } from "@/lib/catalog-data";
import KarmaIcon from "@/components/karma-icon";
import { clearSession } from "@/lib/api";

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

type NavItem = {
  href: string;
  label: string;
  icon?: LucideIcon;
  emoji?: string;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const MAIN_LINK = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
};

const STATIC_GROUPS_REST: NavGroup[] = [
  {
    label: "Karma Verification",
    items: [
      {
        href: "/dashboard/verification",
        label: "Verification Analytics",
        icon: ShieldCheck,
      },
    ],
  },
  {
    label: "Karma Guru",
    items: [
      {
        href: "/dashboard/karma-guru",
        label: "Chatbot",
        icon: MessageSquare,
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        href: "/dashboard/settings",
        label: "Profile & Settings",
        icon: Settings,
      },
    ],
  },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const domains = useKarmaDomains();

  const groups: NavGroup[] = [
    {
      label: "Karma Sections",
      items: domains.map((domain) => ({
        href: `/dashboard/karma/${domain.id}`,
        label: domain.name.replace(" Karma", ""),
        emoji: domain.icon,
      })),
    },
    ...STATIC_GROUPS_REST,
  ];

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(`${href}/`);

  const logout = () => {
    clearSession({ reason: "logged-out" });
    router.replace("/login?reason=logged-out");
  };

  return (
    <aside className={`dash-sidebar${open ? " open" : ""}`} aria-label="Dashboard navigation">
      <Link href="/" className="dash-brand" onClick={onClose} aria-label="KarmChakra home">
        <span className="dash-brand-mark">
          <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1" />
            <circle cx="20" cy="20" r="12.5" stroke="currentColor" strokeWidth="1" />
            <path
              d="M20 4v6M20 30v6M4 20h6M30 20h6M8.5 8.5l4.2 4.2M27.3 27.3l4.2 4.2M31.5 8.5l-4.2 4.2M12.7 27.3l-4.2 4.2"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="20" cy="20" r="4" fill="currentColor" />
          </svg>
        </span>
        <span className="dash-brand-copy">
          <span className="dash-brand-title">KarmChakra</span>
          <span className="dash-brand-tagline">Ancient Wisdom × Modern AI</span>
        </span>
      </Link>

      <nav className="dash-nav">
        <Link
          href={MAIN_LINK.href}
          className={`dash-nav-link${isActive(MAIN_LINK.href) ? " active" : ""}`}
          onClick={onClose}
        >
          <MAIN_LINK.icon />
          {MAIN_LINK.label}
        </Link>

        {groups.map((group) => (
          <div key={group.label}>
            <div className="dash-nav-label">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`dash-nav-link${isActive(item.href) ? " active" : ""}`}
                  onClick={onClose}
                >
                  {Icon ? <Icon /> : (
                    <span className="dash-nav-emoji">
                      <KarmaIcon icon={item.emoji ?? "sprout"} size={17} />
                    </span>
                  )}
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="dash-sidebar-bottom">
        <div className="dash-quote-card">
          <img src="/assets/login_karm.webp" alt="" aria-hidden="true" width={132} height={132} loading="lazy" />
          <p>“Live with Karma, Grow with Wisdom.”</p>
          <span>Your daily reminder</span>
        </div>

        <button type="button" className="dash-logout" onClick={logout}>
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </aside>
  );
}
