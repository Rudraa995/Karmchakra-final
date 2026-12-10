import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "120px 24px",
        textAlign: "center",
      }}
    >
      <div>
        <p className="section-kicker">LOST ON THE PATH</p>
        <h1 style={{ fontSize: "clamp(48px, 8vw, 96px)", margin: "12px 0" }}>404</h1>
        <p style={{ color: "var(--muted)", marginBottom: 28 }}>
          This page could not be found. Perhaps the karma you seek is elsewhere.
        </p>
        <Link href="/" className="btn kc-primary-btn">
          Return Home
        </Link>
      </div>
    </main>
  );
}
