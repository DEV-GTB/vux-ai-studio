import { Logo } from '../components/Logo'
import { VuxLandingHero } from '../components/landing/vux-landing-hero'
import '../styles/landing-hero.css'

export function Landing({ onGetStarted, onTerms }) {
  return (
    <div
      className="min-h-screen overflow-x-hidden"
      style={{ fontFamily: 'Inter, sans-serif', background: '#0b1326', color: '#dae2fd' }}
    >
      {/* TopNavBar */}
      <header
        className="fixed top-0 w-full z-50 backdrop-blur-md border-b transition-all duration-200 ease-in-out"
        style={{ background: 'rgba(11, 19, 38, 0.84)', borderColor: 'rgba(38, 51, 74, 0.5)' }}
      >
        <div className="flex justify-between items-center px-margin-mobile md:px-margin-desktop h-[72px] max-w-[1480px] mx-auto w-full">
          <button onClick={onGetStarted} className="flex items-center gap-2.5 h-10 group" aria-label="VUX AI home">
            <Logo className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <span className="flex flex-col items-start leading-none">
              <span className="font-display font-bold text-base tracking-tight text-white">VUX</span>
              <span className="text-[10px] tracking-[0.2em] text-[#B8C8C8]">AI STUDIO</span>
            </span>
          </button>

          <nav className="hidden md:flex gap-lg">
            <a className="vux-text-link" href="#vux-hero-scene">Platform</a>
            <a className="vux-text-link" href="#vux-hero-scene">Solutions</a>
            <a className="vux-text-link" href="#vux-hero-scene">Resources</a>
            <a className="vux-text-link" href="#vux-hero-scene">Pricing</a>
          </nav>

          <div className="hidden md:flex items-center gap-md">
            <button onClick={onGetStarted} className="btn-primary">
              Sign up
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="pt-[72px]">
        <VuxLandingHero onGetStarted={onGetStarted} />
      </main>

      {/* Footer */}
      <footer className="w-full py-lg border-t" style={{ background: '#060e20', borderColor: 'rgba(38, 51, 74, 0.5)' }}>
        <div className="flex flex-col md:flex-row justify-between items-center px-margin-desktop max-w-[1480px] mx-auto gap-md font-body-sm text-body-sm">
          <div className="text-headline-sm font-bold text-white">VUX AI</div>
          <div style={{ color: '#B8C8C8' }}>© 2024 VUX AI Inc. All rights reserved.</div>
          <div className="flex gap-md">
            <a className="vux-text-link" href="#">Privacy Policy</a>
            <button className="vux-text-link vux-text-link--button" onClick={onTerms}>Terms of Service</button>
            <a className="vux-text-link" href="#">Security</a>
            <a className="vux-text-link" href="#">Status</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
