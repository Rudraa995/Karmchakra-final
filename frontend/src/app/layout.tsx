import type { Metadata, Viewport } from "next";
import { Open_Sans } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "@/styles/style.css";
import "@/styles/reactbits.css";
import "@/styles/app.css";
import "@/styles/tailwind.css";
import SessionManager from "@/components/session-manager";

const openSans = Open_Sans({
  subsets: ["latin"],
  variable: "--font-open-sans",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#100702",
};

export const metadata: Metadata = {
  title: "KarmChakra — Every Good Action Creates Positive Change",
  description:
    "KarmChakra is an AI-powered platform that recognizes, verifies and rewards real-world good karma across six sacred domains.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={openSans.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <SessionManager />
        {children}
      </body>
    </html>
  );
}
