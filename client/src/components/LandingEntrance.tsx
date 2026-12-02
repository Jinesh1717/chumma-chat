import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Dices, ShieldCheck, Lock, AlertCircle, ShieldAlert, ArrowRight, Flame } from 'lucide-react';
import { AVATAR_LIST, generateFunnyNickname } from '../data/campusData.js';
import { UserSession } from '../types.js';

interface LandingEntranceProps {
  onAuthenticated: (session: UserSession) => void;
  allowedDomain?: string;
}

export const LandingEntrance: React.FC<LandingEntranceProps> = ({
  onAuthenticated,
  allowedDomain = 'gecidukki.ac.in'
}) => {
  const [nickname, setNickname] = useState(() => generateFunnyNickname());
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_LIST[0]);
  const [email, setEmail] = useState(`student.cs@${allowedDomain}`);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRejected, setIsRejected] = useState(false);

  const handleRandomizeNickname = () => {
    setNickname(generateFunnyNickname());
  };

  const handleEnterLounge = async (targetEmail?: string) => {
    const finalEmail = targetEmail || email;
    if (!finalEmail.trim()) {
      setErrorMsg('Please enter your institutional college email.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setIsRejected(false);

    try {
      const apiUrl = typeof window !== 'undefined' && window.location.port === '5173'
        ? 'http://localhost:4000/api/auth/verify'
        : '/api/auth/verify';

      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: finalEmail.trim() })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setIsRejected(true);
        setErrorMsg(
          data.message ||
            `Access Denied: Only institutional accounts from @${allowedDomain} are authorized.`
        );
        setLoading(false);
        return;
      }

      onAuthenticated({
        ...data.data,
        pseudonym: nickname.trim() || data.data.pseudonym,
        avatarEmoji: selectedAvatar.emoji,
        avatarColor: selectedAvatar.color
      });
    } catch (err) {
      console.error(err);
      const domain = finalEmail.split('@')[1];
      if (domain === allowedDomain) {
        onAuthenticated({
          sessionToken: `session_${Date.now()}`,
          pseudonym: nickname.trim() || 'CanteenHustler_99',
          avatarColor: selectedAvatar.color,
          avatarEmoji: selectedAvatar.emoji,
          allowedDomain: allowedDomain
        });
      } else {
        setIsRejected(true);
        setErrorMsg(`Access Denied: Only verified accounts from @${allowedDomain} are authorized.`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden bg-[#0d0106] text-rose-50 select-none">
      {/* Dynamic Animated Gradient Mesh Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-[25%] -left-[10%] w-[650px] h-[650px] rounded-full bg-gradient-to-br from-[#ff4370]/25 to-[#ff85a1]/10 blur-[120px] animate-pulse-slow" />
        <div className="absolute top-[40%] -right-[15%] w-[700px] h-[700px] rounded-full bg-gradient-to-bl from-[#9f1239]/30 to-[#4c0519]/20 blur-[130px] animate-pulse-slow" />
        <div className="absolute -bottom-[20%] left-[20%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-[#ff4370]/20 to-transparent blur-[140px] animate-pulse-slow" />
        {/* Subtle cyber grid texture */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,67,112,0.12)_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />
      </div>

      {/* Main Glassmorphic Card */}
      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-[#1a080f]/75 backdrop-blur-xl border border-rose-500/25 shadow-2xl shadow-rose-950/60 overflow-hidden"
      >
        {/* Top Header Badge */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-[#ff4370] animate-pulse" />
            <span>2D High-Energy Campus Lounge</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-center text-white tracking-tight mb-1">
          Campus Drift & Lounge
        </h1>
        <p className="text-center text-xs text-rose-300/80 mb-6 font-medium">
          Real-Time Anonymous Student Matchmaking • Mini-Games • Soundboard
        </p>

        {/* Institutional Domain Indicator */}
        <div className="flex items-center justify-between px-3.5 py-2 mb-5 rounded-xl bg-white/5 border border-rose-400/20 text-xs font-medium">
          <div className="flex items-center gap-1.5 text-rose-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Campus Domain:</span>
          </div>
          <span className="font-mono font-bold bg-[#ff4370]/20 text-white px-2 py-0.5 rounded border border-[#ff4370]/30">
            @{allowedDomain}
          </span>
        </div>

        {/* Error / Rejection Screen */}
        {isRejected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-5 p-3.5 rounded-xl bg-red-950/80 border border-red-500/40 text-red-100 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-200">Domain Restriction Enforced</p>
                <p className="text-rose-200/90 mt-0.5">{errorMsg}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* 1. Floating Avatar Selector */}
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
                  onClick={() => setSelectedAvatar(av)}
                  title={av.label}
                  className={`aspect-square rounded-2xl flex items-center justify-center text-xl transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] scale-110 shadow-lg shadow-rose-500/40 border border-white/60'
                      : 'bg-white/5 hover:bg-white/10 border border-rose-500/20 hover:scale-105'
                  }`}
                >
                  <span>{av.emoji}</span>
                  {isSelected && (
                    <motion.div
                      layoutId="avatar-glow"
                      className="absolute inset-0 rounded-2xl ring-2 ring-white pointer-events-none"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Custom Nickname Input with Auto-Generator */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Campus Nickname
            </label>
            <button
              onClick={handleRandomizeNickname}
              className="flex items-center gap-1 text-[11px] font-bold text-[#ff85a1] hover:text-white transition-colors cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Randomize</span>
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 24))}
              placeholder="e.g. BacklogSlayer_99"
              className="w-full px-4 py-2.5 text-sm font-bold rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370] focus:ring-1 focus:ring-[#ff4370]"
            />
          </div>
        </div>

        {/* 3. Institutional Email Input */}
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
              className="w-full px-4 py-2.5 text-sm rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370] focus:ring-1 focus:ring-[#ff4370]"
            />
            <Lock className="w-4 h-4 text-rose-400/50 absolute right-3.5 top-3" />
          </div>
        </div>

        {/* Action Button: "Jump into Campus Lounge" */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleEnterLounge()}
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-2xl font-black text-sm bg-gradient-to-r from-[#ff4370] via-[#ff5c8a] to-[#ff85a1] hover:opacity-95 text-white shadow-xl shadow-rose-500/35 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Jump into Campus Lounge</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </motion.button>

        {/* Test Accounts Quick-Switch */}
        <div className="mt-5 pt-4 border-t border-rose-500/20 text-xs">
          <p className="text-[10px] uppercase font-bold text-rose-300/70 text-center mb-2 tracking-wider">
            Quick Multi-User Testing
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setEmail(`student.cs@${allowedDomain}`);
                handleEnterLounge(`student.cs@${allowedDomain}`);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-left transition-colors cursor-pointer"
            >
              <div className="font-bold text-white text-[11px]">Student A (CS)</div>
              <div className="text-[10px] text-rose-300/70 truncate">cs@{allowedDomain}</div>
            </button>
            <button
              onClick={() => {
                setEmail(`student.ec@${allowedDomain}`);
                handleEnterLounge(`student.ec@${allowedDomain}`);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-left transition-colors cursor-pointer"
            >
              <div className="font-bold text-white text-[11px]">Student B (EC)</div>
              <div className="text-[10px] text-rose-300/70 truncate">ec@{allowedDomain}</div>
            </button>
          </div>

          <button
            onClick={() => {
              setEmail('visitor@gmail.com');
              handleEnterLounge('visitor@gmail.com');
            }}
            className="w-full mt-2 py-1.5 px-3 rounded-lg bg-red-950/40 hover:bg-red-900/40 border border-red-500/25 text-rose-300 text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            <span>Test Rejection with Non-College Domain (@gmail.com)</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
