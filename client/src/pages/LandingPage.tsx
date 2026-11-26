import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Hero } from '@/components/landing/Hero';
import { PromiseStrip } from '@/components/landing/PromiseStrip';
import { FlatsPanels } from '@/components/landing/FlatsPanels';
import { QuizCallout } from '@/components/landing/QuizCallout';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { HouseRules } from '@/components/landing/HouseRules';

export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <PromiseStrip />
        <FlatsPanels />
        <QuizCallout />
        <HowItWorks />
        <HouseRules />
      </main>
      <SiteFooter />
    </>
  );
}
