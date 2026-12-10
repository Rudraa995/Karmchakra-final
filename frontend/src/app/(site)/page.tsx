import SiteFooter from "@/components/site-footer";
import AnimatedContent from "@/components/reactbits/animated-content";
import Hero from "@/components/home/hero";
import KarmaGrid from "@/components/home/karma-grid";
import ImpactGrid from "@/components/home/impact-grid";

export default function HomePage() {
  return (
    <>
      <Hero />

      <section className="about-section" id="about">
        <div className="container kc-container">
          <div className="about-grid-simple">
            <AnimatedContent className="about-copy-simple" distance={40}>
              <span className="section-kicker">WHY KARMCHAKRA</span>
              <h2>
                Good Actions, <span>Made Visible.</span>
              </h2>
              <p>
                Most good done in the world goes unseen and unremembered. KarmChakra exists to change that
                — turning quiet, everyday acts of seva, protection, learning and care into a living record
                you can watch grow. Every verified karma feeds both your own journey and the collective
                impact of everyone walking this path with you.
              </p>
              <p>
                Whether it&apos;s a tree planted, a meal shared, or an hour spent teaching, KarmChakra&apos;s
                AI recognizes it, verifies it, and turns it into <strong>Karma Mudrā</strong> — so the good
                you create is never lost to time.
              </p>
            </AnimatedContent>

            <AnimatedContent distance={40} delay={0.1} reverse>
              <blockquote className="quote-card-simple">
                <span className="quote-mark-simple" aria-hidden="true">
                  “
                </span>
                <p className="quote-text-simple">
                  You have the right to perform your actions, but you are not entitled to the fruits of
                  those actions.
                </p>
                <div className="quote-divider-simple" />
                <footer className="quote-attribution-simple">— The Bhagavad Gita, 2.47</footer>
              </blockquote>
            </AnimatedContent>
          </div>
        </div>
      </section>

      <section id="karmas" className="karmas-section">
        <div className="container kc-container">
          <AnimatedContent className="section-heading">
            <span className="section-kicker">SIX DOMAINS</span>
            <h2>The Six Karmas</h2>
            <p>Every act of good belongs to a domain of the chakra. Choose your path.</p>
            <span className="heading-divider" />
          </AnimatedContent>

          <AnimatedContent distance={40} delay={0.05}>
            <KarmaGrid />
          </AnimatedContent>
        </div>
      </section>

      <section className="impact-section">
        <div className="container kc-container">
          <AnimatedContent className="impact-panel">
            <ImpactGrid />
          </AnimatedContent>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
