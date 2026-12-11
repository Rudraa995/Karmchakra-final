import SiteNav from "@/components/site-nav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="kc-skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteNav />
      {children}
    </>
  );
}
