import React, { useState } from 'react';
import {
  Dices,
  ShieldCheck,
  Mail,
  KeyRound,
  ArrowRight,
  MessageSquare,
  Sun,
  Moon,
  AlertCircle,
} from 'lucide-react';
import { AVATAR_LIST, generateFunnyNickname } from '../data/campusData.js';
import { UserSession } from '../types.js';
import { Button, Card, Badge, IconButton, Toast } from './ui/index.js';
import { ThemeMode } from '../hooks/useTheme.js';

interface LandingEntranceProps {
  onAuthenticated: (session: UserSession) => void;
  allowedDomain?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const API_BASE =
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:4000'
    : '';

export const LandingEntrance: React.FC<LandingEntranceProps> = ({
  onAuthenticated,
  allowedDomain = 'gecidukki.ac.in',
  theme,
  onToggleTheme,
}) => {
  const [step, setStep] = useState<'email' | 'otp' | 'profile'>('email');
  const [verifiedData, setVerifiedData] = useState<UserSession | null>(null);
  const [nickname, setNickname] = useState(() => generateFunnyNickname());
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_LIST[0]);
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your college email address.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch(`${API_BASE}/api/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.message || `Only @${allowedDomain} accounts are authorized.`);
        return;
      }

      setInfoMsg(data.message || 'Verification code sent to your college email.');
      setStep('otp');
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: otpCode.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Verification failed.');
        return;
      }

      setVerifiedData(data.data);
      setStep('profile');
    } catch {
      setErrorMsg('Unable to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedData) return;
    onAuthenticated({
      ...verifiedData,
      pseudonym: nickname.trim() || verifiedData.pseudonym,
      avatarEmoji: selectedAvatar.emoji,
      avatarColor: selectedAvatar.color,
    });
  };

  const handleDevLogin = async (targetEmail: string) => {
    if (!import.meta.env.DEV) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_BASE}/api/auth/dev-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Domain rejected.');
        return;
      }

      setVerifiedData(data.data);
      setStep('profile');
    } catch {
      setErrorMsg('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center p-4 transition-colors duration-200">
      <div className="fixed top-4 right-4">
        <IconButton
          label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </IconButton>
      </div>

      <Card className="w-full max-w-md">
        {/* Logo & Value Prop */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-11 h-11 rounded-card bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-sm">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Campus Lounge
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Anonymous campus chat and mini-games for verified students.
          </p>
        </div>

        <div className="flex items-center justify-between px-3 py-2 mb-4 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Verified college email
          </span>
          <Badge variant="accent">@{allowedDomain}</Badge>
        </div>

        {errorMsg && (
          <div className="mb-4">
            <Toast variant="danger" title="Verification error" message={errorMsg} />
          </div>
        )}

        {infoMsg && !errorMsg && step === 'otp' && (
          <div className="mb-4">
            <Toast variant="success" message={infoMsg} />
          </div>
        )}

        {/* STEP 1A: EMAIL */}
        {step === 'email' && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label
                htmlFor="college-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Verify college email
              </label>
              <div className="relative">
                <input
                  id="college-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`name@${allowedDomain}`}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-600"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              <span>Send verification code</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </form>
        )}

        {/* STEP 1B: OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="otp-code"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  6-digit verification code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setOtpCode('');
                    setErrorMsg(null);
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Change email
                </button>
              </div>
              <div className="relative">
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono tracking-widest rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              <span>Verify code</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </form>
        )}

        {/* STEP 2: AVATAR & NICKNAME */}
        {step === 'profile' && (
          <form onSubmit={handleCompleteProfile} className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Choose an avatar
              </span>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_LIST.map((av) => {
                  const selected = selectedAvatar.id === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      aria-label={av.label}
                      aria-pressed={selected}
                      onClick={() => setSelectedAvatar(av)}
                      className={`aspect-square rounded-control flex items-center justify-center text-lg border transition-colors duration-150 cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-600 ring-2 ring-indigo-600/30'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span aria-hidden="true">{av.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="nickname-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nickname
                </label>
                <button
                  type="button"
                  onClick={() => setNickname(generateFunnyNickname())}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Randomize</span>
                </button>
              </div>
              <input
                id="nickname-input"
                type="text"
                maxLength={24}
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value.slice(0, 24))}
                className="w-full px-3 py-2 text-sm rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              <span>Enter Lounge</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </form>
        )}

        {/* Dev-only test helpers */}
        {import.meta.env.DEV && step === 'email' && (
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center mb-2">
              Dev Quick Login
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleDevLogin(`student.cs@${allowedDomain}`)}
              >
                Student A (CS)
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleDevLogin(`student.ec@${allowedDomain}`)}
              >
                Student B (EC)
              </Button>
            </div>
            <button
              type="button"
              onClick={() => handleDevLogin('visitor@gmail.com')}
              className="w-full mt-2 py-1.5 px-3 rounded-control text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 border border-red-200 dark:border-red-800 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Test invalid domain (@gmail.com)</span>
            </button>
          </div>
        )}
      </Card>
    </div>
  );
};
