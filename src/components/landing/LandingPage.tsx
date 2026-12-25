import { cookies } from "next/headers";
import type { Locale } from "@/lib/i18n/config";
import { landingJsonLd } from "@/lib/seo";
import { LandingNav } from "./Nav";
import { Hero } from "./Hero";
import { Faq, Features, Product, Workflow } from "./Sections";
import { BackToTop, CallToAction, Footer } from "./Closing";

export async function LandingPage({ locale }: { locale: Locale }) {
  // Only changes where the buttons lead; /dashboard still verifies the session itself.
  const signedIn = (await cookies()).has("an_user");

  return (
    <div className="min-h-dvh bg-background">
      {/* Fixed content from this repository, never user input. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(landingJsonLd(locale)).replace(/</g, "\\u003c") }} />
      <LandingNav signedIn={signedIn} />
      <main id="main">
        <Hero signedIn={signedIn} />
        <Product />
        <Features />
        <Workflow />
        <Faq />
        <CallToAction signedIn={signedIn} />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
