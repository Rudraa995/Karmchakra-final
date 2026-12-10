"use client";

import ChatWidget from "@/components/dashboard/ChatWidget";

export default function DashboardKarmaGuruPage() {
  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Karma Guru</h1>
          <p>Guidance, motivation and dharma support — awake whenever you need it.</p>
        </div>
      </div>

      <ChatWidget mode="full" />
    </>
  );
}
