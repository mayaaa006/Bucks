import { useNavigate } from "react-router-dom";
import Button from "../components/Button";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Sticky Nav */}
      <nav className="sticky top-4 mx-4 z-40 bg-paper/90 backdrop-blur-[24px] border-2 border-ink rounded-xl p-4 flex justify-between items-center">
        <div className="font-dela text-2xl tracking-tighter uppercase">
          Bucks
        </div>
        <div className="flex gap-4">
          <Button variant="nav" onClick={() => navigate("/login")}>
            Login
          </Button>
          <Button variant="nav" onClick={() => navigate("/signup")}>
            Sign Up
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 mt-20 grid grid-cols-12 gap-8 items-center">
        <div className="col-span-7">
          <h1 className="font-dela text-[8rem] leading-[0.85] uppercase tracking-tighter glitch-hover mb-8 relative">
            Settle Up. <br />
            <span
              className="text-transparent"
              style={{ WebkitTextStroke: "3px #09090B" }}
            >
              No Drama.
            </span>
            {/* Sticker Badge */}
            <div className="absolute top-0 right-10 bg-acid text-ink font-space font-bold py-2 px-6 rounded-full border-2 border-ink -rotate-2 text-xl shadow-brutal-sm">
              BETA V1
            </div>
          </h1>
          <p className="font-space text-2xl font-medium mb-8 max-w-lg">
            Track shared expenses, IOUs, and balances with your crew in
            real-time.
          </p>
          <Button
            variant="secondary"
            className="text-xl"
            onClick={() => navigate("/signup")}
          >
            Get Started Free
          </Button>
        </div>

        <div className="col-span-5 relative">
          <div className="bg-ink rounded-[32px] border-2 border-ink h-[500px] w-full overflow-hidden relative shadow-brutal-lg">
            <div className="absolute inset-0 opacity-40 mix-blend-overlay bg-[url('/path/to/texture.jpg')] bg-cover"></div>

            {/* Card 1: The Original (Moved to bottom left, fully visible) */}
            <div className="absolute bottom-12 left-8 bg-paper border-2 border-ink rounded-xl p-6 shadow-brutal-lg animate-bounce [animation-duration:4s] z-10 -rotate-2 hover:rotate-0 transition-transform">
              <div className="font-dela text-xl">Dinner @ Manya's</div>
              <div className="font-space font-bold text-acid bg-ink px-3 py-1 inline-block mt-2 rounded">
                YOU OWE ₨240
              </div>
            </div>

            {/* Card 2: New (Top right, different color, delayed bounce) */}
            <div className="absolute top-16 right-8 bg-acid border-2 border-ink rounded-xl p-6 shadow-brutal-lg animate-bounce [animation-duration:5s] [animation-delay:1s] z-10 rotate-3 hover:rotate-0 transition-transform">
              <div className="font-dela text-xl">Uber to Club</div>
              <div className="font-space font-bold text-ink bg-paper border-2 border-ink px-3 py-1 inline-block mt-2 rounded">
                Paras OWES ₨150
              </div>
            </div>

            {/* Card 3: New (Dead center, overlapping, settled state) */}
            <div className="absolute top-20 left-12 bg-paper border-2 border-ink rounded-xl p-6 shadow-brutal-lg animate-bounce [animation-duration:6s] [animation-delay:2s] z-20 hover:scale-105 transition-transform">
              <div className="font-dela text-2xl">Wifi Bill</div>
              <div className="font-space font-bold text-paper bg-ink px-3 py-1 inline-block mt-2 rounded">
                SETTLED UP ✓
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bento Category Grid */}
      <section className="max-w-7xl mx-auto px-4 mt-32 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Large 2x2 Card */}
        <div className="md:col-span-2 bg-ink text-paper p-10 rounded-[32px] border-2 border-ink shadow-brutal relative overflow-hidden group transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-none">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=1000')] bg-cover opacity-40 mix-blend-overlay"></div>
          <h3 className="font-dela text-4xl uppercase relative z-10">
            Split Bills,
            <br />
            Not Friendships.
          </h3>
        </div>

        {/* Small 1x1 Card 1 */}
        <div className="bg-acid p-8 rounded-[32px] border-2 border-ink shadow-brutal bg-dots transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-none flex flex-col justify-between">
          <span className="font-space font-bold text-xl uppercase">
            Analytics
          </span>
          <h3 className="font-dela text-3xl mt-12">Who owes what?</h3>
        </div>

        {/* Small 1x1 Card 2 
        <div className="bg-paper p-8 rounded-[32px] border-2 border-ink shadow-brutal transition-transform hover:-translate-y-1 hover:-translate-x-1 hover:shadow-none flex flex-col justify-between md:col-start-3">
          <span className="font-space font-bold text-xl uppercase text-ink/60">
            Integrations
          </span>
          <h3 className="font-dela text-3xl mt-12">Venmo & CashApp</h3>
        </div> */}
      </section>

      {/* Brutalist Footer */}
      <footer className="bg-ink text-paper w-full py-20 px-4 mt-32 border-t-2 border-ink">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Newsletter */}
          <div className="md:col-span-2">
            <h2 className="font-dela text-4xl uppercase mb-4">
              Stay in the loop
            </h2>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="ENTER EMAIL"
                className="bg-transparent border-2 border-paper rounded-xl px-4 py-3 font-space text-paper placeholder:text-paper/50 focus:outline-none focus:border-acid w-full max-w-sm"
              />
              <button className="bg-acid text-ink font-dela uppercase px-8 rounded-xl border-2 border-paper hover:bg-paper transition-colors">
                Submit
              </button>
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-mono text-sm opacity-50 mb-4 uppercase">
              Store
            </h3>
            <ul className="flex flex-col gap-2 font-dela uppercase tracking-wide">
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  Merch
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  Premium
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-sm opacity-50 mb-4 uppercase">
              Social
            </h3>
            <ul className="flex flex-col gap-2 font-dela uppercase tracking-wide">
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  Twitter
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  GitHub
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-acid transition-colors">
                  Discord
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
