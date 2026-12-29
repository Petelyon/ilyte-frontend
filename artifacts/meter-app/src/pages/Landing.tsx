import { Link } from "wouter";
import { Zap, Wifi, ShieldCheck, Clock, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@assets/IMG_1210_1784201203626.png";

const features = [
  {
    icon: <Wifi className="w-6 h-6 text-primary" />,
    title: "Direct to Meter",
    desc: "Units are sent straight to your meter over a secure connection — the moment you pay.",
  },
  {
    icon: <Zap className="w-6 h-6 text-primary" />,
    title: "No Token Needed",
    desc: "Forget the 20-digit code. No typing, no errors. Your light comes on automatically.",
  },
  {
    icon: <Clock className="w-6 h-6 text-primary" />,
    title: "Instant Delivery",
    desc: "Power is restored in seconds — not minutes. Works 24/7, even at midnight.",
  },
  {
    icon: <ShieldCheck className="w-6 h-6 text-primary" />,
    title: "Secure & Reliable",
    desc: "Every transaction is encrypted end-to-end. Your meter, your money, protected.",
  },
];

const steps = [
  { step: "1", text: "Create your free account" },
  { step: "2", text: "Link your prepaid meter" },
  { step: "3", text: "Fund your wallet & choose an amount" },
  { step: "4", text: "Units go straight to your meter — instantly" },
];

export function Landing() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="iLyte" className="w-9 h-9 rounded-xl object-cover" />
            <span className="font-bold text-xl tracking-tight text-gray-900">iLyte</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="outline" className="rounded-full px-5 font-semibold">
                Sign In
              </Button>
            </Link>
            <Link href="/signup">
              <Button className="rounded-full px-5 font-semibold">
                Sign Up <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 bg-gradient-to-b from-amber-50 via-white to-white relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm px-4 py-2 rounded-full mb-8">
            <Zap className="w-4 h-4" />
            No tokens. No typing. Just power.
          </div>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-gray-900 leading-tight tracking-tight mb-6">
            Electricity units,{" "}
            <span className="text-primary">straight to</span>{" "}
            your meter.
          </h1>
          <p className="text-xl text-gray-500 max-w-xl mx-auto mb-10 leading-relaxed">
            iLyte sends power directly to your prepaid meter the moment you pay —
            no 20-digit code, no manual entry, no delay.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <Button size="lg" className="rounded-full px-8 text-base font-bold h-14 shadow-lg shadow-primary/20">
                <Zap className="w-5 h-5 mr-2" />
                Get Started Free
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="rounded-full px-8 text-base font-semibold h-14">
                Sign In
              </Button>
            </Link>
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400">
            {["Instant delivery", "Bank-level security", "24/7 support"].map((t) => (
              <div key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">Why iLyte?</h2>
            <p className="text-lg text-gray-500 max-w-xl mx-auto">We built what every Nigerian electricity user has been waiting for.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {features.map((f) => (
              <div key={f.title} className="bg-gray-50 rounded-2xl p-8 border border-gray-100 hover:border-primary/30 hover:shadow-md transition-all">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">{f.icon}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6 bg-amber-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">How it works</h2>
            <p className="text-lg text-gray-500">Four steps. Less than 30 seconds.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {steps.map((s, i) => (
              <div key={s.step} className="relative flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-white text-xl font-extrabold shadow-md shadow-primary/30">
                  {s.step}
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-7 left-[calc(50%+28px)] right-0 border-t-2 border-dashed border-primary/30" />
                )}
                <p className="text-gray-700 font-medium leading-snug">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Wallet explainer */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-900 rounded-3xl p-10 md:p-14 text-white flex flex-col md:flex-row items-center gap-10">
            <div className="flex-1 space-y-4">
              <h2 className="text-3xl font-extrabold">One wallet. Every meter.</h2>
              <p className="text-gray-400 text-lg leading-relaxed">
                Fund your iLyte wallet, then buy units for any meter you've linked — home, shop, or a family member's. Send money to other iLyte users too, with zero fees.
              </p>
            </div>
            <div className="flex-shrink-0 bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3 min-w-[240px]">
              <div>
                <p className="text-xs text-gray-500 mb-1">Wallet Balance</p>
                <p className="font-bold text-white text-lg">₦12,500.00</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Linked Meters</p>
                <p className="font-mono font-bold text-primary text-lg">2 active</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">P2P Transfers</p>
                <p className="font-medium text-white">Zero fees</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-gray-900 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-8">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-4xl font-extrabold mb-4">Ready to keep your lights on?</h2>
          <p className="text-gray-400 text-lg mb-10">Create your free iLyte account in under a minute.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/signup">
              <Button size="lg" className="rounded-full px-10 text-base font-bold h-14">
                Create Free Account <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="rounded-full px-10 text-base font-bold h-14 border-white/20 text-white hover:bg-white/5">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 border-t border-white/5 py-8 px-6 text-center text-gray-500 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src={logo} alt="iLyte" className="w-6 h-6 rounded-lg object-cover" />
          <span className="font-semibold text-white">iLyte</span>
        </div>
        <p>© {new Date().getFullYear()} iLyte. All rights reserved.</p>
      </footer>
    </div>
  );
}
