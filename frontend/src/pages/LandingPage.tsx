import { Nav, Hero, Marquee, StatsStrip, Features, Testimonials, HowItWorks, CTA, Footer } from './LandingPage.sections'

export function LandingPage() {
  return (
    <div className="min-h-screen text-white" style={{ background: '#07051a' }}>
      <Nav />
      <Hero />
      <Marquee />
      <StatsStrip />
      <Features />
      <section id="testimonials">
        <Testimonials />
      </section>
      <HowItWorks />
      <CTA />
      <Footer />
    </div>
  )
}
