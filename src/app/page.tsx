import { cookies } from "next/headers";
import { LandingNav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Faq, Features, Product, Workflow } from "@/components/landing/Sections";
import { BackToTop, CallToAction, Footer } from "@/components/landing/Closing";

export default async function Landing() {
  // Only changes where the buttons lead; /dashboard still verifies the session itself.
  const signedIn = (await cookies()).has("an_user");

  return (
    <div className="min-h-dvh bg-background">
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
