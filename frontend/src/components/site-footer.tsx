import { Flower2 } from "lucide-react";

export default function SiteFooter() {
  return (
    <footer className="kc-footer">
      <div className="container text-center">
        <span className="footer-symbol" aria-hidden="true">
          <Flower2 size={26} />
        </span>
        <p className="footer-tagline">Every Good Action Creates Positive Change</p>
        <p className="footer-caption">KarmChakra · AI-powered karma recognition for a better Bharat</p>
      </div>
    </footer>
  );
}
