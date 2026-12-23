import { CtaSection } from "@/components/site/cta-section";
import { ExploreEvents } from "@/components/site/explore-events";
import { ForOrganizers } from "@/components/site/for-organizers";
import { Hero } from "@/components/site/hero";
import { HowItWorks } from "@/components/site/how-it-works";
import { SiteFooter } from "@/components/site/site-footer";
import { EventsHeader } from "@/components/site/events-header";
import { Testimonials } from "@/components/site/testimonials";

export default function Home() {
  return (
    <>
      <EventsHeader active="Home" />
      <main>
        <Hero />
        <ExploreEvents />
        <HowItWorks />
        <ForOrganizers />
        <Testimonials />
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  );
}
