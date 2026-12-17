import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth, API } from '../context/AuthContext';

type ErrorType = 'credentials' | 'locked' | 'network' | 'unknown' | null;

function getErrorType(msg: string): ErrorType {
  const m = msg.toLowerCase();
  if (m.includes('locked')) return 'locked';
  if (m.includes('invalid email or password')) return 'credentials';
  if (m.includes('failed to fetch') || m.includes('network')) return 'network';
  return 'unknown';
}

const ERROR_CONFIGS: Record<NonNullable<ErrorType>, { icon: string; title: string; color: string; bg: string; border: string }> = {
  credentials: { icon: '🔑', title: 'Invalid credentials', color: 'text-red-300', bg: 'bg-red-500/10', border: 'border-red-500/25' },
  locked: { icon: '🔒', title: 'Account locked', color: 'text-orange-300', bg: 'bg-orange-500/10', border: 'border-orange-500/25' },
  network: { icon: '📡', title: 'Cannot reach server', color: 'text-yellow-300', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
  unknown: { icon: '⚠️', title: 'Something went wrong', color: 'text-red-300', bg: 'bg-red-500/10', border: 'border-red-500/25' },
};

export function SignIn() {
  const { login, setSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<1 | 2>(1); // 1 = Password, 2 = OTP
  
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorType, setErrorType] = useState<ErrorType>(null);

  const [touched, setTouched] = useState({ email: false, password: false });

  const handleSubmitPassword = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!email || !password) return;

    setError(''); setErrorType(null); setLoading(true);
    
    try {
      // Call the login endpoint (which generates the OTP)
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.detail || 'Login failed');

      if (data.mfa_required) {
        setStep(2); // Move to OTP step
      }
    } catch (err: any) {
      setError(err.message);
      setErrorType(getErrorType(err.message));
    } finally { 
      setLoading(false); 
    }
  };

    const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!otp) return;

    setError(''); setErrorType(null); setLoading(true);

    try {
      // Send the email and OTP as a JSON body
      const res = await fetch(`${API}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, otp: otp })
      });
      
      const data = await res.json();

      if (!res.ok) throw new Error(data.detail || 'Invalid OTP');

      // Save the token to localStorage
      setSession(data.access_token, data.user, data.force_password_change);

      // Redirect based on role
      if (data.force_password_change) {
        navigate('/change-password');
      } else if (data.user?.Role === 'Admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message);
      setErrorType(getErrorType(err.message));
    } finally { 
      setLoading(false); 
    }
  };

  const cfg = errorType ? ERROR_CONFIGS[errorType] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="bg-blue-950/60 backdrop-blur-sm rounded-2xl p-8 border border-blue-800/50 shadow-xl animate-slide-up">

          <div className="text-center mb-8">
            <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">
              {step === 1 ? 'Welcome back' : 'Enter Verification Code'}
            </h1>
            <p className="text-blue-400 text-sm">
              {step === 1 ? 'Sign in to your TrueSite account' : `We sent a code to ${email}`}
            </p>
          </div>

          {cfg && error && (
            <div className={`mb-5 p-4 rounded-xl border ${cfg.bg} ${cfg.border}`}>
              <div className="flex items-start gap-3">
                <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${cfg.color}`} />
                <div>
                  <p className={`text-sm font-semibold ${cfg.color}`}>{cfg.icon} {cfg.title}</p>
                  <p className={`text-xs mt-1 ${cfg.color} opacity-80`}>{error}</p>
                </div>
              </div>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleSubmitPassword} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm text-blue-300 mb-1.5 font-medium">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500" />
                  <input
                    type="email" value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" disabled={loading}
                    className="url-input w-full pl-10 pr-4 py-3 rounded-xl text-white text-sm bg-blue-900/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-blue-300 mb-1.5 font-medium">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500" />
                  <input
                    type={showPass ? 'text' : 'password'} value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••" disabled={loading}
                    className="url-input w-full pl-10 pr-10 py-3 rounded-xl text-white text-sm bg-blue-900/50"
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-300">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3 mt-4 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:scale-[1.02] disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Checking...</> : 'Continue →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
               <div>
                <label className="block text-sm text-blue-300 mb-1.5 font-medium">6-Digit Code</label>
                <div className="relative">
                  <input
                    type="text" value={otp}
                    onChange={e => setOtp(e.target.value)}
                    placeholder="123456" maxLength={6} disabled={loading}
                    className="url-input w-full py-3 rounded-xl text-white text-center text-lg tracking-widest bg-blue-900/50"
                  />
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3 mt-4 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:scale-[1.02] disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Verifying...</> : 'Sign In →'}
              </button>

              <button type="button" onClick={() => setStep(1)} disabled={loading}
                className="w-full text-xs text-blue-400 hover:text-white mt-2 text-center">
                Back to login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}