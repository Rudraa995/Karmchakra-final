import { API_BASE_URL, apiRequest } from "@/lib/api";

export type ChatUser = {
  id: number;
  name: string;
};

export type GuruUserContext = {
  status: "LOGGED_IN";
  user: ChatUser;
  totalMudra: number;
  level: number;
  levelTitle: string;
  totalActions: number;
  actionsThisMonth: number;
  verification: { verified: number; pending: number; rejected: number };
  domains: {
    slug: string;
    actions: number;
    mudra: number;
    completion: number;
    verified: number;
    pending: number;
    rejected: number;
  }[];
  recent: {
    title: string;
    domain: string;
    date: string;
    status: string;
    mudra: number;
  }[];
  text: string;
};

type MeResponse = {
  id?: number;
  full_name?: string;
  email?: string;
};

type SummaryResponse = {
  total_mudra: number;
  level: number;
  level_title: string;
  total_actions: number;
  actions_this_month: number;
  verification: { verified: number; pending: number; rejected: number };
  domains: {
    slug: string;
    actions: number;
    mudra: number;
    completion: number;
    verified: number;
    pending: number;
    rejected: number;
  }[];
  recent: {
    title: string;
    domain: string;
    date: string;
    status: string;
    mudra: number;
  }[];
};

const DOMAIN_LABEL: Record<string, string> = {
  prakriti: "Prakriti (Nature)",
  jeeva: "Jeeva (Living Beings)",
  suraksha: "Suraksha (Protection)",
  samaj: "Samaj (Society)",
  arogya: "Arogya (Health & Life)",
  vidya: "Vidya (Knowledge)",
  seva: "Seva (Selfless Service)",
};

/** Verify the existing FastAPI JWT and return the current user. */
export async function getChatUser(token: string): Promise<ChatUser | null> {
  try {
    const me = await apiRequest<MeResponse>(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    return {
      id: Number(me.id),
      name: me.full_name || "Karma Yogi",
    };
  } catch {
    return null;
  }
}

function formatDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

/** Builds a compact, user-scoped context from the existing dashboard API. */
export async function buildUserContext(
  token: string,
  user: ChatUser,
): Promise<GuruUserContext> {
  let summary: SummaryResponse | null = null;

  try {
    summary = await apiRequest<SummaryResponse>(
      `${API_BASE_URL}/api/dashboard/summary`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
  } catch {
    summary = null;
  }

  const verification = summary?.verification ?? {
    verified: 0,
    pending: 0,
    rejected: 0,
  };
  const domains = summary?.domains ?? [];
  const recent = summary?.recent ?? [];
  const totalMudra = summary?.total_mudra ?? 0;
  const level = summary?.level ?? 1;
  const levelTitle = summary?.level_title ?? "Karma Yogi";

  const domainLines = domains.map((domain) => {
    const label = DOMAIN_LABEL[domain.slug] ?? domain.slug;
    return `${label}: ${domain.actions} actions, ${domain.mudra} Mudrā, ${domain.completion}%`;
  });

  const recentLines = recent.slice(0, 10).map((item) => {
    const label = DOMAIN_LABEL[item.domain] ?? item.domain;
    return `${item.title} (${label}) — ${formatDate(item.date)} — ${item.status} — +${item.mudra} Mudrā`;
  });

  const text = [
    `Name: ${user.name}`,
    `Total Karma Mudrā: ${totalMudra}`,
    `Level: ${level} (${levelTitle})`,
    `Total actions: ${summary?.total_actions ?? 0}`,
    `Actions this month: ${summary?.actions_this_month ?? 0}`,
    `Verification: verified ${verification.verified}, pending ${verification.pending}, rejected ${verification.rejected}`,
    "Per-karma progress:",
    ...domainLines.map((line) => `- ${line}`),
    "Recent submissions:",
    ...(recentLines.length
      ? recentLines.map((line) => `- ${line}`)
      : ["- No submissions yet"]),
  ].join("\n");

  return {
    status: "LOGGED_IN",
    user,
    totalMudra,
    level,
    levelTitle,
    totalActions: summary?.total_actions ?? 0,
    actionsThisMonth: summary?.actions_this_month ?? 0,
    verification,
    domains,
    recent,
    text,
  };
}
