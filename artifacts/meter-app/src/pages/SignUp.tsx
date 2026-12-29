import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Zap, AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@assets/IMG_1210_1784201203626.png";
import { useAuth } from "@/context/AuthContext";

const PHONE_PATTERN = /^(?:\+?234|0)\d{10}$/;

export function SignUp() {
  const [, navigate] = useLocation();
  const { signup } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      setError("Enter a valid Nigerian phone number, e.g. 08012345678.");
      return;
    }

    setSubmitting(true);
    const result = await signup({
      fullName: fullName.trim(),
      email: email.trim(),
      phoneNumber: phone.trim() || undefined,
      password,
    });

    if (result.success) {
      // Fresh accounts have no linked meter yet — send them there first.
      navigate("/my-meters");
    } else {
      setError(result.error || "Registration failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Left branding panel */}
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
            Create your<br />iLyte account.
          </h2>
          <p className="text-gray-800/80 text-lg leading-relaxed">
            Sign up, then link your prepaid meter. Fund your wallet, buy units, and your light comes on — automatically.
          </p>
          <div className="space-y-4">
            {[
              { step: "1", label: "Create your account" },
              { step: "2", label: "Link your prepaid meter" },
              { step: "3", label: "Fund your wallet & buy units" },
            ].map((s) => (
              <div key={s.step} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-900/20 flex items-center justify-center text-sm font-bold text-gray-900">
                  {s.step}
                </div>
                <span className="text-gray-900 font-medium">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-gray-800/60 text-sm">© {new Date().getFullYear()} iLyte</div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <Link href="/">
          <div className="lg:hidden flex items-center gap-2 mb-10 cursor-pointer">
            <img src={logo} alt="iLyte" className="w-9 h-9 rounded-xl object-cover" />
            <span className="font-bold text-xl tracking-tight text-gray-900">iLyte</span>
          </div>
        </Link>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Create account</h1>
            <p className="text-gray-500">You'll link your prepaid meter in the next step.</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="signup-fullname" className="text-sm font-semibold text-gray-700">Full Name</Label>
              <Input
                id="signup-fullname"
                type="text"
                placeholder="e.g. Ada Lovelace"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="h-12 text-base rounded-xl border-gray-200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-email" className="text-sm font-semibold text-gray-700">Email</Label>
              <Input
                id="signup-email"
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
              <Label htmlFor="signup-phone" className="text-sm font-semibold text-gray-700">
                Phone Number <span className="text-gray-400 font-normal">(optional)</span>
              </Label>
              <Input
                id="signup-phone"
                type="tel"
                placeholder="e.g. 08012345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 text-base rounded-xl border-gray-200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-password" className="text-sm font-semibold text-gray-700">Password</Label>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="h-12 text-base rounded-xl border-gray-200 pr-12"
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="signup-confirm-password" className="text-sm font-semibold text-gray-700">Confirm Password</Label>
              <Input
                id="signup-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                className="h-12 text-base rounded-xl border-gray-200"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2.5 text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full h-12 text-base font-bold rounded-xl mt-2">
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Create Account
                </span>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link href="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
