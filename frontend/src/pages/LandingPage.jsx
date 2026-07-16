import { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowUp, Play, Shield, Brain, TrendingUp, Clock,
  User, Sparkles, ChevronDown, CheckCircle, Star,
  BarChart2, PieChart, Zap, Globe, Lock, Target,
  ChevronRight, ArrowRight, DollarSign, Lightbulb,
  BookOpen, Award, Users, Cpu
} from 'lucide-react';

const NAV_LINKS = ['Home', 'About Us', 'Features', 'How It Works', 'Pricing', 'Insights'];

export default function LandingPage({ onGetStarted, onLogin }) {
  const [activeNav, setActiveNav] = useState('Home');

  const scrollTo = (id) => {
    setActiveNav(id);
    const el = document.getElementById(id.toLowerCase().replace(/\s+/g, '-'));
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Highlight active nav on scroll
  useEffect(() => {
    const sections = NAV_LINKS.map(n => ({
      id: n.toLowerCase().replace(/\s+/g, '-'),
      label: n,
    }));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const label = sections.find(s => s.id === entry.target.id)?.label;
            if (label) setActiveNav(label);
          }
        });
      },
      { threshold: 0.35 }
    );
    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[#07111d] text-white overflow-x-hidden">

      {/* ── Sticky Navbar ── */}
      <nav className="sticky top-0 z-50 flex items-center justify-between px-8 py-4 bg-[#07111d]/90 backdrop-blur border-b border-white/8">
        <div className="flex items-center gap-3">
          <button
            onClick={onGetStarted}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] text-white font-semibold text-sm transition-all duration-200 shadow-[0_0_20px_rgba(10,191,184,0.3)]"
          >
            <ArrowLeft size={15} />
            Get Started
          </button>
          <button
            onClick={onLogin}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/20 hover:border-white/40 text-white/90 font-semibold text-sm transition-all duration-200 bg-white/5 hover:bg-white/10"
          >
            <User size={15} />
            Log In
          </button>
        </div>

        <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          {NAV_LINKS.map((item) => (
            <button
              key={item}
              onClick={() => scrollTo(item)}
              className={`text-sm font-medium transition-colors duration-200 ${
                activeNav === item
                  ? 'text-white border-b-2 border-[#0abfb8] pb-0.5'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-white font-bold text-lg leading-tight">Roa Financial</div>
            <div className="text-white/50 text-xs">Your Financial Future, Intelligently</div>
          </div>
          <div className="flex items-end gap-0.5 h-8">
            {[3, 5, 7, 6, 8].map((h, i) => (
              <div key={i} className="w-1.5 rounded-sm bg-[#0abfb8]" style={{ height: `${h * 4}px`, opacity: 0.7 + i * 0.06 }} />
            ))}
          </div>
        </div>
      </nav>

      {/* ══════════════════════════════════════════
          SECTION 1 — HOME / HERO
      ══════════════════════════════════════════ */}
      <section id="home" className="min-h-[calc(100vh-65px)] flex flex-col">
        <div className="flex-1 flex items-center px-8 lg:px-16 gap-8 pt-4 pb-0 relative">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#0abfb8]/5 rounded-full blur-3xl" />
            <div className="absolute bottom-1/3 right-1/3 w-80 h-80 bg-[#0abfb8]/4 rounded-full blur-3xl" />
          </div>

          {/* Left */}
          <div className="flex-1 max-w-xl relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-6">
              <span className="text-[#0abfb8] text-sm font-medium">AI-Powered Financial Intelligence</span>
              <Sparkles size={14} className="text-[#0abfb8]" />
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold leading-tight mb-6">
              <span className="text-white">See Clearly,</span><br />
              <span className="text-[#0abfb8]">Make Better</span><br />
              <span className="text-[#0abfb8]">Decisions</span>
            </h1>
            <p className="text-white/55 text-base leading-relaxed mb-8 max-w-md">
              A smart platform powered by Digital Twin technology to simulate your financial decisions and explore their future impact before you act.
            </p>
            <div className="flex items-center gap-4 mb-8">
              <button
                onClick={onGetStarted}
                className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] text-white font-semibold transition-all duration-200 shadow-[0_0_24px_rgba(10,191,184,0.35)]"
              >
                <ArrowLeft size={16} />
                Explore the Platform
              </button>
              <button className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl border border-white/25 hover:border-white/40 text-white/80 hover:text-white font-semibold transition-all duration-200 bg-white/5 hover:bg-white/10">
                Watch Demo Video
                <div className="w-7 h-7 rounded-full border border-white/30 flex items-center justify-center">
                  <Play size={12} fill="currentColor" />
                </div>
              </button>
            </div>
            <div className="flex items-center gap-2 text-white/45 text-sm">
              <Shield size={15} className="text-[#0abfb8]/70" />
              <span>Trusted by thousands of users in Saudi Arabia</span>
            </div>
          </div>

          {/* Right: Dashboard mockup */}
          <div className="flex-1 flex items-center justify-center relative min-h-[440px] pr-12">
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[420px] h-32 pointer-events-none">
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[380px] h-12 rounded-full bg-[#0abfb8]/20 blur-2xl" />
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[340px] h-6 rounded-full bg-[#0abfb8]/30 blur-xl" />
            </div>
            <div className="relative z-10 mb-8 group/main transition-all duration-300 hover:z-30 cursor-pointer" style={{ perspective: '1200px' }}>
              <div className="w-[360px] rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-b from-[#0d1e2e] to-[#091520] shadow-2xl transition-all duration-300 group-hover/main:shadow-[0_0_48px_rgba(10,191,184,0.22)]"
                style={{ transform: 'rotateY(-8deg) rotateX(4deg)', transformStyle: 'preserve-3d' }}>
                <div className="px-5 pt-4 pb-3 border-b border-white/8">
                  <div className="text-white/80 font-semibold text-sm mb-0.5">Future Financial Projection</div>
                  <div className="flex items-center gap-1 text-white/40 text-xs"><span>Years</span><ChevronDown size={11} /></div>
                </div>
                <div className="px-5 pt-3 pb-4">
                  <div className="text-white/50 text-xs mb-0.5">Total Projected Assets</div>
                  <div className="text-white font-bold text-2xl mb-0.5">1,245,000</div>
                  <div className="text-white/40 text-xs mb-4">SAR</div>
                  <svg viewBox="0 0 320 100" className="w-full h-24" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0abfb8" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#0abfb8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,90 C40,85 60,75 90,65 C120,55 140,50 160,42 C180,34 200,28 220,20 C240,12 270,8 320,5 L320,100 L0,100 Z" fill="url(#chartGrad)" />
                    <path d="M0,90 C40,85 60,75 90,65 C120,55 140,50 160,42 C180,34 200,28 220,20 C240,12 270,8 320,5" fill="none" stroke="#0abfb8" strokeWidth="2.5" strokeLinecap="round" />
                    {[[0,90],[80,66],[160,42],[240,20],[320,5]].map(([x,y],i) => (
                      <circle key={i} cx={x} cy={y} r="3.5" fill="#0abfb8" />
                    ))}
                  </svg>
                  <div className="flex justify-between text-white/35 text-[10px] mt-1">
                    {['Now','Year 1','Year 2','Year 3','Year 4','Year 5'].map(l => <span key={l}>{l}</span>)}
                  </div>
                </div>
              </div>
            </div>
            {/* Floating: Plan to Buy a Home */}
            <div className="absolute left-0 top-1/3 z-20 w-36 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-3 shadow-xl cursor-pointer transition-all duration-300 hover:scale-[1.12] hover:z-30 hover:border-[#0abfb8]/30 hover:shadow-[0_0_32px_rgba(10,191,184,0.18)]" style={{ transformOrigin: 'left center' }}>
              <div className="w-full h-20 rounded-lg bg-gradient-to-br from-[#0d2535] to-[#1a3a4a] mb-2 flex items-center justify-center">
                <svg viewBox="0 0 80 60" className="w-20 h-16 opacity-80">
                  <rect x="0" y="0" width="80" height="60" fill="#0a2030" />
                  <rect x="10" y="30" width="60" height="30" fill="#1a3a4a" rx="2" />
                  <polygon points="5,32 40,10 75,32" fill="#2a5a6a" />
                  <rect x="28" y="40" width="14" height="20" fill="#0d2535" rx="1" />
                  <rect x="46" y="38" width="14" height="10" fill="#0abfb8" opacity="0.4" rx="1" />
                </svg>
              </div>
              <div className="text-white/70 text-[10px] font-medium mb-1">Plan to Buy a Home</div>
              <div className="text-white/50 text-[10px]">Predicted Outcome</div>
              <div className="flex items-center gap-1 mt-0.5">
                <div className="w-2 h-2 rounded-full bg-[#0abfb8]" />
                <span className="text-[#0abfb8] text-[10px] font-semibold">Achievable</span>
              </div>
            </div>
            {/* Floating: Expected Income */}
            <div className="absolute right-0 top-4 z-20 w-44 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-4 shadow-xl cursor-pointer transition-all duration-300 hover:scale-[1.12] hover:z-30 hover:border-[#0abfb8]/30 hover:shadow-[0_0_32px_rgba(10,191,184,0.18)]" style={{ transformOrigin: 'right top' }}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-[#0abfb8]/15 flex items-center justify-center">
                  <div className="w-4 h-4 rounded bg-[#0abfb8]/60" />
                </div>
                <span className="text-white/50 text-xs">Expected Income</span>
              </div>
              <div className="text-white font-bold text-2xl leading-tight">320,000</div>
              <div className="text-white/40 text-xs mt-0.5">SAR Annually</div>
            </div>
            {/* Floating: Financial Health */}
            <div className="absolute right-0 bottom-12 z-20 w-44 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-4 shadow-xl cursor-pointer transition-all duration-300 hover:scale-[1.12] hover:z-30 hover:border-[#0abfb8]/30 hover:shadow-[0_0_32px_rgba(10,191,184,0.18)]" style={{ transformOrigin: 'right bottom' }}>
              <div className="text-white/70 text-xs font-medium mb-3">Financial Health</div>
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 flex-shrink-0">
                  <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90">
                    <circle cx="28" cy="28" r="22" fill="none" stroke="#0abfb8" strokeOpacity="0.15" strokeWidth="6" />
                    <circle cx="28" cy="28" r="22" fill="none" stroke="#0abfb8" strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={`${0.87 * 2 * Math.PI * 22} ${2 * Math.PI * 22}`} />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-white font-bold text-xs">87%</span>
                  </div>
                </div>
                <div>
                  <div className="text-[#0abfb8] font-bold text-lg leading-none">87%</div>
                  <div className="text-white/50 text-xs mt-0.5">Excellent</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features strip */}
        <div className="border-t border-white/8 bg-[#071018]/80">
          <div className="grid grid-cols-4 divide-x divide-white/8">
            {[
              { icon: <Shield size={26} className="text-[#0abfb8]" />, title: 'Bank-Level Security', desc: 'We protect your data with the highest security standards and encryption.' },
              { icon: <Brain size={26} className="text-[#0abfb8]" />, title: 'Advanced AI Intelligence', desc: 'Smart analysis and AI-powered recommendations tailored to your financial situation.' },
              { icon: <TrendingUp size={26} className="text-[#0abfb8]" />, title: 'Accurate Forecasts', desc: 'Realistic and reliable simulations with proven accuracy for your financial decisions.' },
              { icon: <Clock size={26} className="text-[#0abfb8]" />, title: 'Save Time & Effort', desc: 'Understand your results before you commit and stay one step ahead.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex flex-col items-center text-center px-8 py-8 gap-4 hover:bg-white/3 transition-colors duration-200">
                <div className="w-14 h-14 rounded-2xl border border-[#0abfb8]/25 bg-[#0abfb8]/10 flex items-center justify-center">{icon}</div>
                <div>
                  <div className="text-white font-semibold text-sm mb-2">{title}</div>
                  <div className="text-white/45 text-xs leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 2 — ABOUT US
      ══════════════════════════════════════════ */}
      <section id="about-us" className="py-28 px-8 lg:px-16 relative">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 gap-16 items-center">
            {/* Left */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-6">
                <span className="text-[#0abfb8] text-sm font-medium">Who We Are</span>
              </div>
              <h2 className="text-4xl font-bold mb-6 leading-tight">
                Built for the Future of <span className="text-[#0abfb8]">Personal Finance</span>
              </h2>
              <p className="text-white/55 text-base leading-relaxed mb-6">
                Roa Financial (رؤية المالية) was founded with a single mission: to give every person in Saudi Arabia access to the same financial intelligence that was once reserved for institutions and the ultra-wealthy.
              </p>
              <p className="text-white/55 text-base leading-relaxed mb-8">
                We combine cutting-edge AI with Digital Twin technology to create a living simulation of your finances — so you can test decisions, see consequences, and act with total confidence.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { value: '50K+', label: 'Active Users' },
                  { value: '98%', label: 'Forecast Accuracy' },
                  { value: 'SAR 2B+', label: 'Assets Simulated' },
                  { value: '4.9★', label: 'User Rating' },
                ].map(({ value, label }) => (
                  <div key={label} className="rounded-2xl border border-white/8 bg-white/3 p-5">
                    <div className="text-[#0abfb8] font-bold text-2xl mb-1">{value}</div>
                    <div className="text-white/50 text-sm">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Timeline / values */}
            <div className="space-y-5">
              {[
                { icon: <Target size={20} className="text-[#0abfb8]" />, title: 'Our Mission', desc: 'Make sophisticated financial planning accessible to every Saudi family, not just the privileged few.' },
                { icon: <Globe size={20} className="text-[#0abfb8]" />, title: 'Our Vision 2030 Alignment', desc: 'We are proud to support Saudi Vision 2030 by driving financial literacy and digital transformation across the Kingdom.' },
                { icon: <Award size={20} className="text-[#0abfb8]" />, title: 'Our Values', desc: 'Transparency, accuracy, and user privacy guide every decision we make. Your data is yours — always.' },
                { icon: <Users size={20} className="text-[#0abfb8]" />, title: 'Our Team', desc: 'A diverse team of AI researchers, financial experts, and engineers united around one goal: your financial clarity.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex gap-4 p-5 rounded-2xl border border-white/8 bg-white/3 hover:border-[#0abfb8]/25 hover:bg-white/5 transition-all duration-200">
                  <div className="w-10 h-10 rounded-xl bg-[#0abfb8]/10 border border-[#0abfb8]/20 flex items-center justify-center flex-shrink-0">
                    {icon}
                  </div>
                  <div>
                    <div className="text-white font-semibold text-sm mb-1">{title}</div>
                    <div className="text-white/50 text-sm leading-relaxed">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-center mt-14">
            <button onClick={() => scrollTo('home')} className="inline-flex items-center gap-1.5 text-white/35 hover:text-[#0abfb8] text-sm transition-colors duration-200 cursor-pointer">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 3 — FEATURES
      ══════════════════════════════════════════ */}
      <section id="features" className="py-28 px-8 lg:px-16 bg-[#05101a] relative">
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-5">
              <span className="text-[#0abfb8] text-sm font-medium">Platform Capabilities</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">Everything You Need to <span className="text-[#0abfb8]">Take Control</span></h2>
            <p className="text-white/50 text-base max-w-xl mx-auto">Six powerful engines working together to give you a complete picture of your financial life.</p>
          </div>

          <div className="grid grid-cols-3 gap-5">
            {[
              {
                icon: <Cpu size={24} className="text-[#0abfb8]" />,
                title: 'Financial Digital Twin',
                desc: 'Creates a living AI model of your financial profile that updates as your life changes. Run "what-if" scenarios risk-free before committing real money.',
                badge: 'Core Engine',
              },
              {
                icon: <Shield size={24} className="text-[#0abfb8]" />,
                title: 'Credit Risk Scoring',
                desc: 'Advanced ML classifier that assesses your credit risk category and score, helping you understand how lenders see you and what you can do to improve.',
                badge: 'AI-Powered',
              },
              {
                icon: <TrendingUp size={24} className="text-[#0abfb8]" />,
                title: 'Investment Suitability',
                desc: 'Matches your age, income, risk tolerance, and goals to the investment products best suited for your profile — from low-risk savings to equity portfolios.',
                badge: 'Personalized',
              },
              {
                icon: <PieChart size={24} className="text-[#0abfb8]" />,
                title: 'AI Expense Categorizer',
                desc: 'Automatically labels your spending across categories like food, housing, transport, and entertainment so you always know where your money goes.',
                badge: 'Smart Tracking',
              },
              {
                icon: <DollarSign size={24} className="text-[#0abfb8]" />,
                title: 'Loan Simulator',
                desc: 'Model any loan — home, car, personal — and see the true long-term cost across different terms, rates, and down payment options before you sign.',
                badge: 'Decision Support',
              },
              {
                icon: <BarChart2 size={24} className="text-[#0abfb8]" />,
                title: 'Scenario Comparison',
                desc: 'Compare two or more financial paths side-by-side. Should you pay off debt or invest? Buy or rent? Get a data-driven answer in seconds.',
                badge: 'Multi-Path Analysis',
              },
            ].map(({ icon, title, desc, badge }) => (
              <div key={title} className="group p-6 rounded-2xl border border-white/8 bg-white/3 hover:border-[#0abfb8]/30 hover:bg-white/5 transition-all duration-300 cursor-pointer">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0abfb8]/10 border border-[#0abfb8]/20 flex items-center justify-center">
                    {icon}
                  </div>
                  <span className="text-[10px] font-semibold text-[#0abfb8] bg-[#0abfb8]/10 border border-[#0abfb8]/20 px-2.5 py-1 rounded-full">
                    {badge}
                  </span>
                </div>
                <div className="text-white font-semibold text-base mb-2">{title}</div>
                <div className="text-white/50 text-sm leading-relaxed">{desc}</div>
                <div className="flex items-center gap-1 mt-4 text-[#0abfb8] text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Learn more <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-14">
            <button onClick={() => scrollTo('home')} className="inline-flex items-center gap-1.5 text-white/35 hover:text-[#0abfb8] text-sm transition-colors duration-200 cursor-pointer">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 4 — HOW IT WORKS
      ══════════════════════════════════════════ */}
      <section id="how-it-works" className="py-28 px-8 lg:px-16 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#0abfb8]/3 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-5">
              <span className="text-[#0abfb8] text-sm font-medium">Simple Process</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">Get Clarity in <span className="text-[#0abfb8]">Four Steps</span></h2>
            <p className="text-white/50 text-base max-w-xl mx-auto">From sign-up to your first personalized financial simulation in under five minutes.</p>
          </div>

          {/* Steps */}
          <div className="relative">
            {/* Connector line */}
            <div className="absolute top-10 left-[calc(12.5%+20px)] right-[calc(12.5%+20px)] h-px bg-gradient-to-r from-transparent via-[#0abfb8]/40 to-transparent hidden lg:block" />

            <div className="grid grid-cols-4 gap-6">
              {[
                { step: '01', icon: <User size={22} className="text-[#0abfb8]" />, title: 'Create Your Profile', desc: 'Enter your income, savings, debt, and goals. Takes less than 2 minutes.' },
                { step: '02', icon: <Cpu size={22} className="text-[#0abfb8]" />, title: 'AI Builds Your Twin', desc: 'Our models instantly create a digital copy of your financial situation.' },
                { step: '03', icon: <Zap size={22} className="text-[#0abfb8]" />, title: 'Run Simulations', desc: 'Test decisions — buy a car, take a loan, invest — and see the impact.' },
                { step: '04', icon: <CheckCircle size={22} className="text-[#0abfb8]" />, title: 'Act with Confidence', desc: 'Make real decisions backed by data, not guesswork.' },
              ].map(({ step, icon, title, desc }, i) => (
                <div key={step} className="flex flex-col items-center text-center relative">
                  <div className="w-20 h-20 rounded-full border-2 border-[#0abfb8]/40 bg-[#0abfb8]/10 flex items-center justify-center mb-4 relative z-10 shadow-[0_0_24px_rgba(10,191,184,0.15)]">
                    {icon}
                    <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#0abfb8] text-[#07111d] text-[10px] font-bold flex items-center justify-center">
                      {i + 1}
                    </div>
                  </div>
                  <div className="text-white font-semibold text-base mb-2">{title}</div>
                  <div className="text-white/50 text-sm leading-relaxed">{desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-16">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] text-white font-semibold transition-all duration-200 shadow-[0_0_32px_rgba(10,191,184,0.3)]"
            >
              Start Your Free Profile <ArrowRight size={16} />
            </button>
            <div className="text-white/35 text-sm mt-3">No credit card required · Free to start</div>
          </div>
          <div className="flex justify-center mt-14">
            <button onClick={() => scrollTo('home')} className="inline-flex items-center gap-1.5 text-white/35 hover:text-[#0abfb8] text-sm transition-colors duration-200 cursor-pointer">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 5 — PRICING
      ══════════════════════════════════════════ */}
      <section id="pricing" className="py-28 px-8 lg:px-16 bg-[#05101a] relative">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-5">
              <span className="text-[#0abfb8] text-sm font-medium">Simple Pricing</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">Choose Your <span className="text-[#0abfb8]">Plan</span></h2>
            <p className="text-white/50 text-base max-w-xl mx-auto">Start free, upgrade when you're ready. No hidden fees.</p>
          </div>

          <div className="grid grid-cols-3 gap-6">
            {[
              {
                name: 'Starter',
                price: 'Free',
                period: 'Forever',
                desc: 'Perfect for getting started with your financial overview.',
                features: ['Financial profile setup', 'Basic credit risk check', 'Expense tracker (50 entries)', '1 scenario comparison / month', 'Community support'],
                cta: 'Get Started Free',
                highlighted: false,
              },
              {
                name: 'Pro',
                price: 'SAR 49',
                period: 'per month',
                desc: 'Full access to all AI engines and unlimited simulations.',
                features: ['Everything in Starter', 'Unlimited simulations', 'Full loan simulator', 'Investment suitability analysis', 'AI expense categorization', 'Priority support', 'PDF financial reports'],
                cta: 'Start Pro Trial',
                highlighted: true,
              },
              {
                name: 'Family',
                price: 'SAR 99',
                period: 'per month',
                desc: 'One plan for the whole household — up to 5 members.',
                features: ['Everything in Pro', 'Up to 5 user profiles', 'Consolidated family dashboard', 'Shared scenario planning', 'Dedicated account manager', 'Arabic language support'],
                cta: 'Try Family Plan',
                highlighted: false,
              },
            ].map(({ name, price, period, desc, features, cta, highlighted }) => (
              <div
                key={name}
                className={`relative p-7 rounded-2xl border flex flex-col transition-all duration-300 ${
                  highlighted
                    ? 'border-[#0abfb8]/60 bg-[#0abfb8]/8 shadow-[0_0_40px_rgba(10,191,184,0.15)]'
                    : 'border-white/8 bg-white/3 hover:border-white/15'
                }`}
              >
                {highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#0abfb8] text-[#07111d] text-xs font-bold">
                    Most Popular
                  </div>
                )}
                <div className="mb-5">
                  <div className="text-white/60 text-sm font-medium mb-1">{name}</div>
                  <div className="flex items-end gap-2">
                    <span className="text-white font-bold text-3xl">{price}</span>
                    <span className="text-white/40 text-sm mb-1">{period}</span>
                  </div>
                  <div className="text-white/45 text-sm mt-2">{desc}</div>
                </div>
                <ul className="space-y-3 flex-1 mb-7">
                  {features.map(f => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle size={15} className="text-[#0abfb8] mt-0.5 flex-shrink-0" />
                      <span className="text-white/65 text-sm">{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={onGetStarted}
                  className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${
                    highlighted
                      ? 'bg-[#0abfb8] hover:bg-[#08aaa4] text-white shadow-[0_0_20px_rgba(10,191,184,0.3)]'
                      : 'border border-white/20 hover:border-white/35 text-white/80 hover:text-white bg-white/5 hover:bg-white/8'
                  }`}
                >
                  {cta}
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-14">
            <button onClick={() => scrollTo('home')} className="inline-flex items-center gap-1.5 text-white/35 hover:text-[#0abfb8] text-sm transition-colors duration-200 cursor-pointer">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SECTION 6 — INSIGHTS
      ══════════════════════════════════════════ */}
      <section id="insights" className="py-28 px-8 lg:px-16 relative">
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-5">
              <span className="text-[#0abfb8] text-sm font-medium">Financial Intelligence</span>
            </div>
            <h2 className="text-4xl font-bold mb-4">Latest <span className="text-[#0abfb8]">Insights</span></h2>
            <p className="text-white/50 text-base max-w-xl mx-auto">Expert articles and data-driven guides to help you make smarter financial decisions.</p>
          </div>

          <div className="grid grid-cols-3 gap-6">
            {[
              {
                category: 'Investing',
                read: '5 min read',
                title: 'How to Start Investing in Saudi Arabia in 2026',
                excerpt: 'A step-by-step guide to the Saudi Exchange (Tadawul), ETFs, and how to build a diversified portfolio starting from SAR 1,000.',
                icon: <TrendingUp size={16} className="text-[#0abfb8]" />,
              },
              {
                category: 'Debt Management',
                read: '4 min read',
                title: 'Should You Pay Off Debt or Invest? The Answer Might Surprise You',
                excerpt: "We ran 10,000 simulations comparing the long-term wealth outcomes of prioritizing debt payoff vs. investing. Here's what we found.",
                icon: <DollarSign size={16} className="text-[#0abfb8]" />,
              },
              {
                category: 'Home Buying',
                read: '7 min read',
                title: 'The True Cost of Buying a Home in Riyadh Right Now',
                excerpt: "Beyond the mortgage: a full breakdown of hidden fees, maintenance costs, and the real ROI of home ownership vs. renting in today's market.",
                icon: <BarChart2 size={16} className="text-[#0abfb8]" />,
              },
              {
                category: 'Credit Score',
                read: '3 min read',
                title: '7 Habits That Are Quietly Hurting Your Credit Score',
                excerpt: 'From high utilization to dormant accounts, these common mistakes can cost you tens of thousands in higher interest rates over your lifetime.',
                icon: <Shield size={16} className="text-[#0abfb8]" />,
              },
              {
                category: 'Budgeting',
                read: '6 min read',
                title: 'The 50/30/20 Rule Adapted for Saudi Salaries',
                excerpt: 'The classic budgeting framework reimagined for Saudi Arabia — accounting for zakat, family obligations, and a rising cost of living.',
                icon: <PieChart size={16} className="text-[#0abfb8]" />,
              },
              {
                category: 'AI & Finance',
                read: '8 min read',
                title: 'What is a Financial Digital Twin and Why Does It Matter?',
                excerpt: 'The technology that powers Roa Financial explained in plain language — and why it represents the biggest leap in personal finance since the spreadsheet.',
                icon: <Lightbulb size={16} className="text-[#0abfb8]" />,
              },
            ].map(({ category, read, title, excerpt, icon }) => (
              <div
                key={title}
                className="group p-6 rounded-2xl border border-white/8 bg-white/3 hover:border-[#0abfb8]/25 hover:bg-white/5 transition-all duration-300 cursor-pointer flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1.5 text-[#0abfb8] text-xs font-semibold bg-[#0abfb8]/10 border border-[#0abfb8]/20 px-2.5 py-1 rounded-full">
                    {icon}
                    {category}
                  </div>
                  <span className="text-white/35 text-xs">{read}</span>
                </div>
                <div className="text-white font-semibold text-base mb-2 leading-snug flex-1">{title}</div>
                <div className="text-white/45 text-sm leading-relaxed mb-4">{excerpt}</div>
                <div className="flex items-center gap-1 text-[#0abfb8] text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Read article <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-14">
            <button onClick={() => scrollTo('home')} className="inline-flex items-center gap-1.5 text-white/35 hover:text-[#0abfb8] text-sm transition-colors duration-200 cursor-pointer">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer CTA ── */}
      <div className="py-20 px-8 text-center border-t border-white/8 bg-[#05101a]">
        <h2 className="text-3xl font-bold mb-4">Ready to See Your Financial Future?</h2>
        <p className="text-white/50 mb-8 max-w-md mx-auto">Join thousands of Saudis who are already making smarter financial decisions with Roa Financial.</p>
        <button
          onClick={onGetStarted}
          className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] text-white font-semibold transition-all duration-200 shadow-[0_0_32px_rgba(10,191,184,0.3)]"
        >
          Get Started — It's Free <ArrowRight size={16} />
        </button>
        <div className="text-white/30 text-sm mt-8">© 2026 Roa Financial · رؤية المالية · All rights reserved</div>
      </div>

    </div>
  );
}
