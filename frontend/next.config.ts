import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // The old public karma detail UI now lives under the authenticated dashboard.
      { source: "/karmas/:domain", destination: "/dashboard/karma/:domain", permanent: false },
      { source: "/index.html", destination: "/", permanent: false },
      { source: "/login.html", destination: "/login", permanent: false },
      { source: "/profile.html", destination: "/profile", permanent: false },
      { source: "/karmguru.html", destination: "/karmguru", permanent: false },
      { source: "/seva.html", destination: "/seva", permanent: false },
      { source: "/seva-activity.html", destination: "/seva", permanent: false },
      { source: "/plant-tree.html", destination: "/karmas/prakriti/log", permanent: false },
      { source: "/jeeva.html", destination: "/karmas/jeeva/log", permanent: false },
      { source: "/suraksha.html", destination: "/karmas/suraksha/log", permanent: false },
      { source: "/samaj.html", destination: "/karmas/samaj/log", permanent: false },
      { source: "/arogya.html", destination: "/karmas/arogya/log", permanent: false },
      { source: "/vidya.html", destination: "/karmas/vidya/log", permanent: false },
    ];
  },
};

export default nextConfig;
