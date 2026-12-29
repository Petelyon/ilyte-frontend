import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Zap, Eye, EyeOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import logo from "@assets/IMG_1210_1784201203626.png";

export function Login() {
  const { login } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email.trim(), password);
    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.error || "Incorrect email or password. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Left branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col justify-between p-14 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-black/10 blur-3xl" />
        </div>
        <Link href="/">
          <div className="relative z-10 flex items-center gap-3 cursor-pointer">
            <img src={logo} alt="iLyte" className="w-11 h-11 rounded-xl object-cover" />
            <span className="font-bold text-2xl tracking-tight text-gray-900">iLyte</span>
          </div>
        </Link>
        <div className="relative z-10 space-y-6">
          <h2 className="text-4xl font-extrabold text-gray-900 leading-tight">
            Power delivered<br />directly to your meter.
          </h2>
          <p className="text-gray-800/80 text-lg leading-relaxed">
            No tokens. No typing. Buy units and your electricity comes on automatically.
          </p>
          <div className="space-y-3">
            {["No 20-digit token needed", "Instant meter delivery", "Works 24/7"].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-black/10 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-gray-900" />
                </div>
                <span className="text-gray-900 font-medium">{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-gray-800/60 text-sm">© {new Date().getFullYear()} iLyte</div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <Link href="/">
          <div className="lg:hidden flex items-center gap-2 mb-10 cursor-pointer">
            <img src={logo} alt="iLyte" className="w-9 h-9 rounded-xl object-cover" />
            <span className="font-bold text-xl tracking-tight text-gray-900">iLyte</span>
          </div>
        </Link>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Welcome back</h1>
            <p className="text-gray-500">Sign in with your email and password.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-gray-700">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 text-base rounded-xl border-gray-200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 text-base rounded-xl border-gray-200 pr-12"
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2.5 text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full h-12 text-base font-bold rounded-xl mt-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : (
                <span className="flex items-center gap-2"><Zap className="w-4 h-4" /> Sign In</span>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            New to iLyte?{" "}
            <Link href="/signup" className="text-primary font-semibold hover:underline">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
