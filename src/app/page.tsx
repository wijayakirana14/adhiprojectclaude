import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LandingNav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Faq, Features, Product, Workflow } from "@/components/landing/Sections";
import { BackToTop, CallToAction, Footer } from "@/components/landing/Closing";

export default async function Landing() {
  // Signed-in users go straight to the dashboard (PRD §4 screen inventory).
  if ((await cookies()).has("an_user")) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-background">
      <LandingNav />
      <main id="main">
        <Hero />
        <Product />
        <Features />
        <Workflow />
        <Faq />
        <CallToAction />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
