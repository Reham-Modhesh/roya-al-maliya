export default function LandingPage({
  onGetStarted,
  onLogin,
}) {
  return (
    <div className="min-h-screen bg-[#06141B] text-white flex flex-col">

      {/* Navbar */}
      <nav className="flex justify-between items-center px-12 py-6">

        <h1 className="text-2xl font-bold text-cyan-400">
          Ro'ya Al-Maliya
        </h1>

        <div className="flex gap-4">

          <button
            onClick={onGetStarted}
            className="px-6 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 transition"
          >
            Get Started
          </button>

          <button
            onClick={onLogin}
            className="px-6 py-2 rounded-lg border border-cyan-500"
          >
            Log In
          </button>

        </div>
      </nav>

      {/* Hero */}

      <div className="flex-1 flex items-center justify-center">

        <div className="max-w-xl">

          <p className="text-cyan-400 mb-4">
            AI Powered Financial Intelligence
          </p>

          <h1 className="text-6xl font-bold leading-tight">

            See Clearly,

            <br />

            <span className="text-cyan-400">
              Make Better Decisions
            </span>

          </h1>

          <p className="mt-8 text-gray-400">

            Simulate your financial future using AI
            and Digital Twin technology.

          </p>

        </div>

      </div>

    </div>
  );
}