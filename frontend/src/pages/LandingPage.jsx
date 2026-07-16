import { ArrowLeft, Play, Shield, Brain, TrendingUp, Clock, BarChart3, User, Sparkles, ChevronDown } from 'lucide-react';

export default function LandingPage({ onGetStarted, onLogin }) {
  return (
    <div className="min-h-screen bg-[#07111d] text-white overflow-hidden flex flex-col">

      {/* ── Navbar ── */}
      <nav className="flex items-center justify-between px-8 py-4 relative z-20">

        {/* Left: CTA buttons */}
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

        {/* Center: Nav links */}
        <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          {['Home', 'About Us', 'Features', 'How It Works', 'Pricing', 'Insights'].map((item) => (
            <a
              key={item}
              href="#"
              className={`text-sm font-medium transition-colors duration-200 ${
                item === 'Home'
                  ? 'text-white border-b-2 border-[#0abfb8] pb-0.5'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              {item}
            </a>
          ))}
        </div>

        {/* Right: Brand */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-white font-bold text-lg leading-tight">Roa Financial</div>
            <div className="text-white/50 text-xs">Your Financial Future, Intelligently</div>
          </div>
          <div className="flex items-end gap-0.5 h-8">
            {[3, 5, 7, 6, 8].map((h, i) => (
              <div
                key={i}
                className="w-1.5 rounded-sm bg-[#0abfb8]"
                style={{ height: `${h * 4}px`, opacity: 0.7 + i * 0.06 }}
              />
            ))}
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <div className="flex-1 flex items-center px-8 lg:px-16 gap-8 pt-4 pb-0 relative">

        {/* Subtle background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#0abfb8]/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/3 right-1/3 w-80 h-80 bg-[#0abfb8]/4 rounded-full blur-3xl" />
        </div>

        {/* Left: Text content */}
        <div className="flex-1 max-w-xl relative z-10">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#0abfb8]/30 bg-[#0abfb8]/10 mb-6">
            <span className="text-[#0abfb8] text-sm font-medium">AI-Powered Financial Intelligence</span>
            <Sparkles size={14} className="text-[#0abfb8]" />
          </div>

          {/* Heading */}
          <h1 className="text-5xl lg:text-6xl font-bold leading-tight mb-6">
            <span className="text-white">See Clearly,</span>
            <br />
            <span className="text-[#0abfb8]">Make Better</span>
            <br />
            <span className="text-[#0abfb8]">Decisions</span>
          </h1>

          {/* Description */}
          <p className="text-white/55 text-base leading-relaxed mb-8 max-w-md">
            A smart platform powered by Digital Twin technology to simulate your financial decisions and explore their future impact before you act.
          </p>

          {/* CTAs */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={onGetStarted}
              className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] text-white font-semibold transition-all duration-200 shadow-[0_0_24px_rgba(10,191,184,0.35)] hover:shadow-[0_0_32px_rgba(10,191,184,0.5)]"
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

          {/* Trust badge */}
          <div className="flex items-center gap-2 text-white/45 text-sm">
            <Shield size={15} className="text-[#0abfb8]/70" />
            <span>Trusted by thousands of users in Saudi Arabia</span>
          </div>
        </div>

        {/* Right: 3-D Dashboard Mockup */}
        <div className="flex-1 flex items-center justify-center relative min-h-[440px]">

          {/* Glow platform */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[420px] h-32 pointer-events-none">
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[380px] h-12 rounded-full bg-[#0abfb8]/20 blur-2xl" />
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[340px] h-6 rounded-full bg-[#0abfb8]/30 blur-xl" />
            {/* Platform rings */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[400px] h-8 border border-[#0abfb8]/25 rounded-full" style={{ transform: 'translateX(-50%) rotateX(70deg)' }} />
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[300px] h-6 border border-[#0abfb8]/35 rounded-full" style={{ transform: 'translateX(-50%) rotateX(70deg)' }} />
          </div>

          {/* Main screen */}
          <div className="relative z-10 mb-8" style={{ perspective: '1200px' }}>
            <div
              className="w-[360px] rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-b from-[#0d1e2e] to-[#091520] shadow-2xl"
              style={{ transform: 'rotateY(-8deg) rotateX(4deg)', transformStyle: 'preserve-3d' }}
            >
              {/* Screen header */}
              <div className="px-5 pt-4 pb-3 border-b border-white/8">
                <div className="text-white/80 font-semibold text-sm mb-0.5">Future Financial Projection</div>
                <div className="flex items-center gap-1 text-white/40 text-xs">
                  <span>Years</span>
                  <ChevronDown size={11} />
                </div>
              </div>

              {/* Chart area */}
              <div className="px-5 pt-3 pb-4">
                <div className="text-white/50 text-xs mb-0.5">Total Projected Assets</div>
                <div className="text-white font-bold text-2xl mb-0.5">1,245,000</div>
                <div className="text-white/40 text-xs mb-4">SAR</div>

                {/* SVG Line Chart */}
                <svg viewBox="0 0 320 100" className="w-full h-24" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0abfb8" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#0abfb8" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Fill area */}
                  <path
                    d="M0,90 C40,85 60,75 90,65 C120,55 140,50 160,42 C180,34 200,28 220,20 C240,12 270,8 320,5 L320,100 L0,100 Z"
                    fill="url(#chartGrad)"
                  />
                  {/* Line */}
                  <path
                    d="M0,90 C40,85 60,75 90,65 C120,55 140,50 160,42 C180,34 200,28 220,20 C240,12 270,8 320,5"
                    fill="none"
                    stroke="#0abfb8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Dots */}
                  {[[0,90],[80,66],[160,42],[240,20],[320,5]].map(([x,y],i) => (
                    <circle key={i} cx={x} cy={y} r="3.5" fill="#0abfb8" />
                  ))}
                </svg>

                {/* X-axis labels */}
                <div className="flex justify-between text-white/35 text-[10px] mt-1">
                  {['Now','Year 1','Year 2','Year 3','Year 4','Year 5'].map(l => (
                    <span key={l}>{l}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Floating card: Plan to Buy a Home (left) */}
          <div className="absolute left-0 top-1/3 z-20 w-36 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-3 shadow-xl">
            <div className="w-full h-20 rounded-lg bg-gradient-to-br from-[#0d2535] to-[#1a3a4a] mb-2 flex items-center justify-center overflow-hidden">
              {/* House illustration */}
              <svg viewBox="0 0 80 60" className="w-20 h-16 opacity-80">
                <rect x="0" y="0" width="80" height="60" fill="#0a2030" />
                <rect x="10" y="30" width="60" height="30" fill="#1a3a4a" rx="2" />
                <polygon points="5,32 40,10 75,32" fill="#2a5a6a" />
                <rect x="28" y="40" width="14" height="20" fill="#0d2535" rx="1" />
                <rect x="46" y="38" width="14" height="10" fill="#0abfb8" opacity="0.4" rx="1" />
              </svg>
            </div>
            <div className="text-white/70 text-[10px] font-medium mb-1">Plan to Buy a Home</div>
            <div className="flex items-center gap-1.5">
              <span className="text-white/50 text-[10px]">Predicted Outcome</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <div className="w-2 h-2 rounded-full bg-[#0abfb8]" />
              <span className="text-[#0abfb8] text-[10px] font-semibold">Achievable</span>
            </div>
          </div>

          {/* Floating card: Expected Income (top right) */}
          <div className="absolute right-0 top-4 z-20 w-44 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-4 shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-[#0abfb8]/15 flex items-center justify-center">
                <div className="w-4 h-4 rounded bg-[#0abfb8]/60" />
              </div>
              <span className="text-white/50 text-xs">Expected Income</span>
            </div>
            <div className="text-white font-bold text-2xl leading-tight">320,000</div>
            <div className="text-white/40 text-xs mt-0.5">SAR Annually</div>
          </div>

          {/* Floating card: Financial Health (bottom right) */}
          <div className="absolute right-0 bottom-12 z-20 w-44 rounded-2xl border border-white/12 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-4 shadow-xl">
            <div className="text-white/70 text-xs font-medium mb-3">Financial Health</div>
            <div className="flex items-center gap-3">
              {/* Donut chart */}
              <div className="relative w-14 h-14 flex-shrink-0">
                <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90">
                  <circle cx="28" cy="28" r="22" fill="none" stroke="#0abfb8" strokeOpacity="0.15" strokeWidth="6" />
                  <circle
                    cx="28" cy="28" r="22"
                    fill="none"
                    stroke="#0abfb8"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${0.87 * 2 * Math.PI * 22} ${2 * Math.PI * 22}`}
                  />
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

      {/* ── Features Strip ── */}
      <div className="mt-auto border-t border-white/8 bg-[#071018]/80">
        <div className="grid grid-cols-4 divide-x divide-white/8">
          {[
            {
              icon: <Shield size={26} className="text-[#0abfb8]" />,
              title: 'Bank-Level Security',
              desc: 'We protect your data with the highest security standards and encryption.',
            },
            {
              icon: <Brain size={26} className="text-[#0abfb8]" />,
              title: 'Advanced AI Intelligence',
              desc: 'Smart analysis and AI-powered recommendations tailored to your financial situation.',
            },
            {
              icon: <TrendingUp size={26} className="text-[#0abfb8]" />,
              title: 'Accurate Forecasts',
              desc: 'Realistic and reliable simulations with proven accuracy for your financial decisions.',
            },
            {
              icon: <Clock size={26} className="text-[#0abfb8]" />,
              title: 'Save Time & Effort',
              desc: 'Understand your results before you commit and stay one step ahead.',
            },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center text-center px-8 py-8 gap-4 hover:bg-white/3 transition-colors duration-200">
              <div className="w-14 h-14 rounded-2xl border border-[#0abfb8]/25 bg-[#0abfb8]/10 flex items-center justify-center">
                {icon}
              </div>
              <div>
                <div className="text-white font-semibold text-sm mb-2">{title}</div>
                <div className="text-white/45 text-xs leading-relaxed">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
