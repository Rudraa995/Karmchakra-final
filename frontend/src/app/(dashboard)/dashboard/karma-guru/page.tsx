"use client";

import ChatWidget from "@/components/dashboard/ChatWidget";

export default function DashboardKarmaGuruPage() {
  return (
    <div className="space-y-6">
      <div className="dash-page-head">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Karma Guru</h1>
          <p className="text-sm text-muted-beige">Guidance, motivation and dharma support — awake whenever you need it.</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-gold/25 bg-gradient-to-br from-[#1c0f08]/95 to-[#0f0805]/95 shadow-[0_0_50px_rgba(217,162,27,0.18)] backdrop-blur-sm">
        <ChatWidget mode="full" />
      </div>
    </div>
  );
}