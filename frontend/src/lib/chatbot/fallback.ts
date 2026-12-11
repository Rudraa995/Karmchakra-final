import type { GuruUserContext } from "./buildUserContext";

const DOMAIN_INFO: Record<string, string> = {
  prakriti:
    "Prakriti Karma is service to nature — tree plantation, watering plants, clean-ups and reducing waste. A verified tree submission earns 10 Mudrā.",
  jeeva:
    "Jeeva Karma is compassion for all living beings — feeding street animals/birds (10), rescue/report (10), and adoption help (20).",
  suraksha:
    "Suraksha Karma is protection — women safety support (100), scam reporting (70), fake-news reporting (60), life-saving support (150).",
  samaj:
    "Samaj Karma is service to society — NGO volunteering (90), awareness programs (70), disaster support (150), community service (80).",
  arogya:
    "Arogya Karma is health and life — awareness drives (80), fitness sessions (60), blood donation (150), health camps (130).",
  vidya:
    "Vidya Karma is knowledge — career counselling (100), digital literacy (80), financial literacy (80), teaching children (90).",
  seva:
    "Seva is selfless service — feeding the hungry (80), donating essentials (60), elderly care (90), community teaching (70).",
};

const DOMAIN_LABEL: Record<string, string> = {
  prakriti: "Prakriti",
  jeeva: "Jeeva",
  suraksha: "Suraksha",
  samaj: "Samaj",
  arogya: "Arogya",
  vidya: "Vidya",
  seva: "Seva",
};

const PRIVATE_HINTS =
  /(mara|mari|mane|my|mera|meri|kitla|kitni|level|mudra|pending|verified|rejected|recent|action|progress|score|submission|account)/i;

function domainFromText(text: string): string | null {
  const lower = text.toLowerCase();
  if (/prakriti|nature|tree|plant/.test(lower)) return "prakriti";
  if (/jeeva|animal|dog|cow|bird|stray/.test(lower)) return "jeeva";
  if (/suraksha|safety|scam|fake news|protect/.test(lower)) return "suraksha";
  if (/samaj|society|ngo|community|disaster/.test(lower)) return "samaj";
  if (/arogya|health|blood|fitness|yoga/.test(lower)) return "arogya";
  if (/vidya|teach|education|literacy|career/.test(lower)) return "vidya";
  if (/seva|hungry|elderly|donate/.test(lower)) return "seva";
  return null;
}

function nextKarma(context: GuruUserContext): string {
  const labels: Record<string, string> = {
    prakriti: "Prakriti",
    jeeva: "Jeeva",
    suraksha: "Suraksha",
    samaj: "Samaj",
    arogya: "Arogya",
    vidya: "Vidya",
  };

  const six = context.domains.filter((domain) => labels[domain.slug]);
  if (!six.length) return "Prakriti Karma — plant or water one sapling today.";

  const lowest = [...six].sort((a, b) => a.actions - b.actions || a.mudra - b.mudra)[0];
  return `${labels[lowest.slug] ?? lowest.slug} Karma — you have ${lowest.actions} actions and ${lowest.mudra} Mudrā here, so this is a good next step.`;
}

const WEEK_PLAN = [
  "Prakriti — aek sapling plant karo ke existing plant ne water karo",
  "Jeeva — street dog/bird ne khavdavvu (photo rakho)",
  "Seva — koi ne aek meal aapo",
  "Arogya — health awareness ni nanakdi post/activity karo",
  "Vidya — koi ne basic digital skill sekhavdo",
  "Samaj — clean-up ke community service ma 30 min aapo",
  "Suraksha — safety awareness family/friends sathe share karo",
];

function weekPlanReply(name?: string): string {
  const who = name ? `${name}, ` : "";
  return `${who}aek saru 7-day plan:\n${WEEK_PLAN.map((item, i) => `${i + 1}. ${item}`).join("\n")}\nDaily aek nanu verifiable deed — photo + GPS sathe submit karo.`;
}

/**
 * Photo guidance used only when the live vision model is unavailable
 * (no key / provider down / free-tier limit). It must never pretend to
 * have seen the photo — it gives the honest submission checklist instead.
 */
function buildPhotoFallbackReply(
  message: string,
  context: GuruUserContext | null,
): string {
  const domain = domainFromText(message.toLowerCase());
  const label = domain ? DOMAIN_LABEL[domain] : null;
  const name = context?.user.name.split(" ")[0];
  const who = name ? `${name}, ` : "";

  return (
    `${who}photo malyo chhe, pan atyare hu eni andar jovi shakto nathi — ` +
    `thodu pacchi pachhu mokljo, hu dhyaan thi joi ne kahish ke enma su chhe. ` +
    `Tya sudhi, submission mate photo aavo hovo joiye:\n` +
    `1. Whole subject frame ma — plant/animal/person aakho dekhaay, action pan dekhaay\n` +
    `2. Divas-na prakash ma, clear ane steady (blur na hoy)\n` +
    `3. Sahi karma select karo${label ? ` — aa photo ${label} mate hovu joiye` : ""}; photo sathe GPS location ${label ? `ane` : `ane tunku description pan mukjo`}\n` +
    `Screenshot no photo na moklso — original photo j saru proof rahe chhe.`
  );
}

export function buildFallbackReply(
  message: string,
  context: GuruUserContext | null,
  hasImage = false,
): string {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (hasImage) {
    return buildPhotoFallbackReply(text, context);
  }

  if (!context) {
    if (PRIVATE_HINTS.test(lower) && /(mara|mari|mane|my|mera|meri|mudra|level|pending|verified|recent|progress|score)/i.test(lower)) {
      return "Tamari personal details jova mate pehla login karo.";
    }

    if (/^(namaste|namaskar|hello|hi|hey)\b/i.test(lower)) {
      return "Namaste 🙏 Hu Karma Guru chu. KarmChakra na 6 karmas, verification, levels ke rewards vishe puchho.";
    }

    if (/week plan|7 day|7-day|weekly plan|saptah|saptaah/.test(lower)) {
      return weekPlanReply();
    }

    const domain = domainFromText(lower);
    if (domain) {
      return `${DOMAIN_INFO[domain]}\n\nAa karma submit karva mate login karo ane Dashboard thi “Submit new karma” open karo.`;
    }

    if (/mudra|points|level/.test(lower)) {
      return "Mudrā e karma currency che. Dar 1,000 Mudrā pachhi level vade che. Detailed progress tamara dashboard ma dekhashe.";
    }

    if (/submit|upload|verify|verification|pending|reject/.test(lower)) {
      return "Karma submit karva photo + GPS + short description joiye. Photo clear hovu joiye ane location sahi hovu joiye. Pending actions review pachhi Verified ke Rejected thay che.";
    }

    if (/suggest|next|which karma|what should|kya karu|su karu/.test(lower)) {
      return "Aaj Prakriti Karma karo — aek sapling plant karo ke water karo. Athva Seva Karma: koi ne meal aapo. Nana, real ane verifiable action thi shuru karo.";
    }

    if (/motivat|tired|give up|continue|lazy|sad|stress/.test(lower)) {
      return "Do your duty, and let go of attachment to the result. Even one small good deed today moves the wheel forward. Hanso, aek nanu karma puro karo.";
    }

    if (/earn|more mudra|points/.test(lower)) {
      return "Mudrā real action thi vadhe che. Clear photo + sahi GPS + description sathe karma submit karo, ane regular aek nanu deed karo. Aek mothu deed mahine ma ek var karta daily nanu deed better che.";
    }

    if (/reward|competition|badge/.test(lower)) {
      return "Prakriti dashboard ma tree rewards ane school/college competitions available che. Tamara dashboard na Prakriti section ma joi shako.";
    }

    if (/signup|sign up|login|account|register/.test(lower)) {
      return "Signup mate full name, email, mobile number ane password joiye. Login email ane password thi thay che.";
    }

    return "Aa vishe mari pase atyare information nathi. Krupaya Dashboard → Karmas athva Login page joi lo.";
  }

  const name = context.user.name.split(" ")[0] || context.user.name;

  if (/^(namaste|namaskar|hello|hi|hey)\b/i.test(lower)) {
    return `Namaste 🙏 ${name}. Tamara pase ${context.totalMudra} Mudrā ane ${context.totalActions} actions che. Kaho, hu su madad karu?`;
  }

  if (/week plan|7 day|7-day|weekly plan|saptah|saptaah/.test(lower)) {
    return weekPlanReply(name);
  }

  if (/(this month|aa mahine|mahina ma|monthly)/.test(lower)) {
    return `${name}, aa mahine tame ${context.actionsThisMonth} actions submit karya chhe. Total ${context.totalActions} actions ane ${context.totalMudra} Mudrā chhe.`;
  }

  const namedDomain = domainFromText(lower);
  if (namedDomain && /(mara|mari|my|progress|kitla|level|actions)/i.test(lower)) {
    const stat = context.domains.find((domain) => domain.slug === namedDomain);
    const label = DOMAIN_LABEL[namedDomain] ?? namedDomain;
    if (stat) {
      return `${name}, tamari ${label} progress: ${stat.actions} actions, ${stat.mudra} Mudrā, ${stat.completion}% complete. Verified ${stat.verified}, pending ${stat.pending}, rejected ${stat.rejected}.`;
    }
  }

  if (/mudra|points|score|total/.test(lower) && /(mara|mari|mane|my|mera|meri|kitla|kitni|total)/i.test(lower)) {
    return `${name}, tamara total ${context.totalMudra} Mudrā che. Level ${context.level} (${context.levelTitle}). Next level mate ${1000 - (context.totalMudra % 1000)} Mudrā baki che.`;
  }

  if (/level|progress/.test(lower)) {
    return `${name}, tame Level ${context.level} (${context.levelTitle}) par cho. Total ${context.totalMudra} Mudrā, ane next level sudhi ${1000 - (context.totalMudra % 1000)} Mudrā baki che.`;
  }

  if (/pending|verified|rejected|verification/.test(lower)) {
    const recent = context.recent
      .slice(0, 3)
      .map((item) => `${item.title} — ${item.status}`)
      .join("; ");
    return `${name}, tamari verification: ${context.verification.verified} verified, ${context.verification.pending} pending, ${context.verification.rejected} rejected.${recent ? `\nRecent: ${recent}.` : ""}`;
  }

  if (/recent|action|submission|activity/.test(lower)) {
    if (!context.recent.length) return `${name}, atyare sudhi koi karma submission nathi. Pehlu action submit karo.`;
    const lines = context.recent
      .slice(0, 3)
      .map((item) => `• ${item.title} — ${item.status} — +${item.mudra} Mudrā`);
    return `${name}, tamara recent actions:\n${lines.join("\n")}`;
  }

  if (/suggest|next|which karma|what should|kya karu|su karu/.test(lower)) {
    return `Namaste 🙏 ${name}, ${nextKarma(context)} Aek nanu verifiable action aaj puro karo.`;
  }

  if (/motivat|tired|give up|continue|lazy|sad|stress/.test(lower)) {
    return `${name}, do your duty and let go of attachment to the result. Even one small verified deed today moves the wheel forward. Tamara next karma thi shuru karo.`;
  }

  if (/earn|more mudra|points/.test(lower) && !/(mara|mari|my|mera|meri|kitla|total)/i.test(lower)) {
    return `Mudrā real action thi vadhe che. Clear photo + sahi GPS + description sathe karma submit karo. Regular aek nanu verifiable deed karo — ${name}, consistency matters.`;
  }

  const domain = domainFromText(lower);
  if (domain) {
    return `${DOMAIN_INFO[domain]}\n\nTamara ${DOMAIN_LABEL[domain] ?? domain} progress dashboard ma joi shako.`;
  }

  if (/submit|upload|verify|how to/.test(lower)) {
    return "Karma submit karva: karma page open karo → activity select karo → clear photo upload karo → GPS location add karo → description lakho → submit karo. Status Pending thashe, review pachhi Verified ke Rejected.";
  }

  if (/reward|competition|badge/.test(lower)) {
    return "Prakriti dashboard na Rewards ane Competitions sections ma tree rewards ane school/college competitions joi shako.";
  }

  return "Aa vishe mari pase atyare information nathi. Tamara Dashboard → Overview athva karma detail page ma javab dekhashe.";
}
