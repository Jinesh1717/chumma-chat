import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Dices, ShieldCheck, Lock, AlertCircle, ShieldAlert, ArrowRight, Flame, Mail, KeyRound } from 'lucide-react';
import { AVATAR_LIST, generateFunnyNickname } from '../data/campusData.js';
import { UserSession } from '../types.js';

interface LandingEntranceProps {
  onAuthenticated: (session: UserSession) => void;
  allowedDomain?: string;
}

const API_BASE =
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:4000'
    : '';

export const LandingEntrance: React.FC<LandingEntranceProps> = ({
  onAuthenticated,
  allowedDomain = 'gecidukki.ac.in'
}) => {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [nickname, setNickname] = useState(() => generateFunnyNickname());
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_LIST[0]);
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isRejected, setIsRejected] = useState(false);

  const handleRandomizeNickname = () => {
    setNickname(generateFunnyNickname());
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter your institutional college email.');
      setIsRejected(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    setIsRejected(false);

    try {
      const res = await fetch(`${API_BASE}/api/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsRejected(true);
        setErrorMsg(data.message || `Only @${allowedDomain} emails are authorized.`);
        return;
      }

      setInfoMsg(data.message || 'Verification code sent to your college email.');
      setStep('otp');
    } catch {
      setIsRejected(true);
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Please enter the 6-digit verification code.');
      setIsRejected(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setIsRejected(false);

    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: otpCode.trim() })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsRejected(true);
        setErrorMsg(data.message || 'Verification failed.');
        return;
      }

      onAuthenticated({
        ...data.data,
        pseudonym: nickname.trim() || data.data.pseudonym,
        avatarEmoji: selectedAvatar.emoji,
        avatarColor: selectedAvatar.color
      });
    } catch {
      setIsRejected(true);
      setErrorMsg('Unable to verify code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Dev-only quick login handler (stripped from production builds by Vite)
  const handleDevLogin = async (targetEmail: string) => {
    if (!import.meta.env.DEV) return;
    setLoading(true);
    setErrorMsg(null);
    setIsRejected(false);

    try {
      const res = await fetch(`${API_BASE}/api/auth/dev-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsRejected(true);
        setErrorMsg(data.message || 'Domain rejected.');
        return;
      }

      onAuthenticated({
        ...data.data,
        pseudonym: nickname.trim() || data.data.pseudonym,
        avatarEmoji: selectedAvatar.emoji,
        avatarColor: selectedAvatar.color
      });
    } catch {
      setIsRejected(true);
      setErrorMsg('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden bg-[#0d0106] text-rose-50 select-none">
      {/* Main Glassmorphic Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-[#1a080f]/85 backdrop-blur-xl border border-rose-500/25 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-[#ff4370]" />
            <span>Campus Lounge</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-center text-white tracking-tight mb-1">
          Campus Lounge
        </h1>
        <p className="text-center text-xs text-rose-300/80 mb-6 font-medium">
          Real-Time Anonymous Student Chat & Mini-Games
        </p>

        <div className="flex items-center justify-between px-3.5 py-2 mb-5 rounded-xl bg-white/5 border border-rose-400/20 text-xs font-medium">
          <div className="flex items-center gap-1.5 text-rose-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Campus Domain:</span>
          </div>
          <span className="font-mono font-bold bg-[#ff4370]/20 text-white px-2 py-0.5 rounded border border-[#ff4370]/30">
            @{allowedDomain}
          </span>
        </div>

        {isRejected && errorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-950/80 border border-red-500/40 text-red-100 text-xs">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-200">Verification Error</p>
                <p className="text-rose-200/90 mt-0.5">{errorMsg}</p>
              </div>
            </div>
          </div>
        )}

        {infoMsg && !isRejected && (
          <div className="mb-5 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 text-xs">
            {infoMsg}
          </div>
        )}

        {/* Avatar Selector */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-rose-300 mb-2">
            Select Your Avatar Badge
          </label>
          <div className="grid grid-cols-6 gap-2">
            {AVATAR_LIST.map((av) => {
              const isSelected = selectedAvatar.id === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  title={av.label}
                  className={`aspect-square rounded-2xl flex items-center justify-center text-xl transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] scale-110 shadow-lg border border-white/60'
                      : 'bg-white/5 hover:bg-white/10 border border-rose-500/20 hover:scale-105'
                  }`}
                >
                  <span>{av.emoji}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Nickname Input */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Campus Nickname
            </label>
            <button
              type="button"
              onClick={handleRandomizeNickname}
              className="flex items-center gap-1 text-[11px] font-bold text-[#ff85a1] hover:text-white transition-colors cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Randomize</span>
            </button>
          </div>

          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, 24))}
            placeholder="e.g. BacklogSlayer_99"
            className="w-full px-4 py-2.5 text-sm font-bold rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370]"
          />
        </div>

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp}>
            <div className="mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-rose-300 mb-1.5">
                College Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`student@${allowedDomain}`}
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370]"
                />
                <Mail className="w-4 h-4 text-rose-400/50 absolute right-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-2xl font-black text-sm bg-gradient-to-r from-[#ff4370] to-[#ff85a1] hover:opacity-95 text-white shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Send Verification Code</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  6-Digit Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setOtpCode('');
                    setErrorMsg(null);
                    setIsRejected(false);
                  }}
                  className="text-[11px] text-rose-300 hover:text-white underline cursor-pointer"
                >
                  Change email
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  className="w-full px-4 py-2.5 text-sm font-mono tracking-widest rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370]"
                />
                <KeyRound className="w-4 h-4 text-rose-400/50 absolute right-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-2xl font-black text-sm bg-gradient-to-r from-[#ff4370] to-[#ff85a1] hover:opacity-95 text-white shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Verify & Jump into Lounge</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Dev-only Quick Testing Controls (stripped in production builds) */}
        {import.meta.env.DEV && (
          <div className="mt-5 pt-4 border-t border-rose-500/20 text-xs">
            <p className="text-[10px] uppercase font-bold text-rose-300/70 text-center mb-2 tracking-wider">
              Dev-Only Quick Testing
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDevLogin(`student.cs@${allowedDomain}`)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-left transition-colors cursor-pointer"
              >
                <div className="font-bold text-white text-[11px]">Student A (CS)</div>
                <div className="text-[10px] text-rose-300/70 truncate">cs@{allowedDomain}</div>
              </button>
              <button
                type="button"
                onClick={() => handleDevLogin(`student.ec@${allowedDomain}`)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-left transition-colors cursor-pointer"
              >
                <div className="font-bold text-white text-[11px]">Student B (EC)</div>
                <div className="text-[10px] text-rose-300/70 truncate">ec@{allowedDomain}</div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleDevLogin('visitor@gmail.com')}
              className="w-full mt-2 py-1.5 px-3 rounded-lg bg-red-950/40 hover:bg-red-900/40 border border-red-500/25 text-rose-300 text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>Test Rejection with Non-College Domain (@gmail.com)</span>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
