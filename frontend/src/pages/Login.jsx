import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth } from '@/api/api-client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Briefcase, Shield, DollarSign } from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { checkAppState } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await auth.login(email, password);
      } else {
        await auth.register(email, password, fullName, 'creator');
      }
      await checkAppState();
      const returnUrl = localStorage.getItem('claraop_return_url') || '/Dashboard';
      localStorage.removeItem('claraop_return_url');
      navigate(returnUrl);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-blue-600 text-white flex-col justify-between p-10">
        <div>
          <Link to="/Home" className="inline-flex items-center gap-2 text-blue-200 hover:text-white text-sm transition-colors mb-12">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center mb-6">
            <span className="text-white font-bold text-xl">C</span>
          </div>
          <h1 className="text-3xl font-bold mb-3">ClaraOP</h1>
          <p className="text-blue-100 text-base max-w-sm leading-relaxed">
            Manage campaigns, track rights, generate invoices — all in one place.
          </p>
        </div>
        <div className="space-y-4">
          {[
            { icon: Briefcase, text: "Campaign & deliverable tracking" },
            { icon: DollarSign, text: "One-click invoice generation" },
            { icon: Shield, text: "Usage rights & contract management" },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                <item.icon className="w-4 h-4 text-blue-200" />
              </div>
              <span className="text-sm text-blue-100">{item.text}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-blue-300">© {new Date().getFullYear()} ClaraOP</p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col bg-slate-50">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200">
          <Link to="/Home" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-xs">C</span>
            </div>
            <span className="font-bold text-slate-800 text-sm">ClaraOP</span>
          </div>
          <div className="w-14" /> {/* spacer for centering */}
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-sm">
            <div className="text-center mb-8">
              <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-sm lg:hidden">
                <span className="text-white font-bold text-xl">C</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-800">
                {isLogin ? 'Welcome back' : 'Get started'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {isLogin ? 'Sign in to continue to ClaraOP' : 'Create your free account'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" className="mt-1 h-11" />
                </div>
              )}
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required className="mt-1 h-11" />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required className="mt-1 h-11" />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
              </Button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-6">
              {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-blue-600 font-semibold hover:underline">
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
