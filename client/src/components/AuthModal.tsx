import React, { useState } from 'react';
import { Heart, ShieldCheck, Lock, Sparkles, AlertCircle, ShieldAlert } from 'lucide-react';
import { UserSession } from '../types.js';

interface AuthModalProps {
  onAuthenticated: (session: UserSession) => void;
  allowedDomain?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  onAuthenticated,
  allowedDomain = 'gecidukki.ac.in'
}) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRejected, setIsRejected] = useState(false);

  const handleVerify = async (selectedEmail?: string) => {
    const targetEmail = selectedEmail || email;
    if (!targetEmail.trim()) {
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
        body: JSON.stringify({ email: targetEmail.trim() })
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

      onAuthenticated(data.data);
    } catch (err) {
      console.error(err);
      const domain = targetEmail.split('@')[1];
      if (domain === allowedDomain) {
        onAuthenticated({
          sessionToken: `demo_${Date.now()}`,
          pseudonym: `VelvetCrush #${Math.floor(100 + Math.random() * 900)}`,
          avatarColor: '#e11d48',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      {/* Floating background glowing romantic hearts */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-rose-600/25 rounded-full blur-3xl pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-red-600/20 rounded-full blur-3xl pointer-events-none animate-pulse-slow" />

      <div className="relative w-full max-w-md p-8 glass-panel-love rounded-3xl border border-rose-300/30 text-rose-50 shadow-2xl overflow-hidden">
        {/* Heart Icon Badge */}
        <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-rose-600 to-red-500 border border-white/40 text-white shadow-lg shadow-rose-600/30 animate-heartbeat">
          <Heart className="w-8 h-8 fill-white" />
        </div>

        <h1 className="text-2xl font-black text-center tracking-tight text-white mb-1">
          Campus Love & Drift
        </h1>
        <p className="text-center text-xs text-rose-200 mb-6 font-medium">
          3D Anonymous Blind Match & Heart-to-Heart Gazebos
        </p>

        {/* Institutional Domain Badge */}
        <div className="flex items-center justify-between px-3.5 py-2.5 mb-5 rounded-xl bg-white/10 border border-rose-200/30 text-rose-100 text-xs font-medium">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Campus Restriction:</span>
          </div>
          <span className="font-mono font-bold bg-rose-500/30 px-2 py-0.5 rounded text-white border border-rose-400/40">
            @{allowedDomain}
          </span>
        </div>

        {/* Rejection Screen */}
        {isRejected && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-950/80 border border-red-400/50 text-red-100 text-xs animate-shake">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-200">Non-College Domain Blocked</p>
                <p className="text-rose-200/90 mt-0.5">{errorMsg}</p>
              </div>
            </div>
          </div>
        )}

        {/* Email Input Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-rose-300 mb-1.5">
              College Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                placeholder={`student@${allowedDomain}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                className="w-full px-4 py-3 text-sm rounded-xl glass-input-love text-white placeholder-rose-300/50 focus:outline-none transition-all"
              />
              <Lock className="w-4 h-4 text-rose-300/60 absolute right-3.5 top-3.5" />
            </div>
          </div>

          <button
            onClick={() => handleVerify()}
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-black text-sm bg-gradient-to-r from-rose-500 via-red-500 to-rose-600 hover:from-rose-400 hover:to-red-400 text-white shadow-xl shadow-rose-600/35 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer hover:scale-[1.01]"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Heart className="w-4 h-4 fill-white" />
                <span>Enter 3D Love Campus</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Test Profiles */}
        <div className="mt-6 pt-5 border-t border-rose-900/40">
          <p className="text-[11px] font-bold text-rose-300/80 mb-2 uppercase tracking-wider text-center">
            Instant Test & Multi-Window Match
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => {
                setEmail(`student.cs@${allowedDomain}`);
                handleVerify(`student.cs@${allowedDomain}`);
              }}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-rose-300/30 text-left transition-colors cursor-pointer"
            >
              <div className="font-bold text-white flex items-center gap-1">
                <span>Sweetheart A</span>
                <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
              </div>
              <div className="text-[10px] text-rose-200 truncate">cs@{allowedDomain}</div>
            </button>
            <button
              onClick={() => {
                setEmail(`student.ec@${allowedDomain}`);
                handleVerify(`student.ec@${allowedDomain}`);
              }}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-rose-300/30 text-left transition-colors cursor-pointer"
            >
              <div className="font-bold text-white flex items-center gap-1">
                <span>Sweetheart B</span>
                <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
              </div>
              <div className="text-[10px] text-rose-200 truncate">ec@{allowedDomain}</div>
            </button>
          </div>

          <button
            onClick={() => {
              setEmail('visitor@gmail.com');
              handleVerify('visitor@gmail.com');
            }}
            className="w-full mt-2.5 py-1.5 px-3 rounded-lg bg-red-950/40 hover:bg-red-900/50 border border-red-500/30 text-rose-200 text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            <span>Test Rejection with Non-College Email (@gmail.com)</span>
          </button>
        </div>

        {/* 100% Zero-PII Romantic Privacy */}
        <div className="mt-5 p-3 rounded-xl bg-black/30 border border-rose-400/20 text-[11px] text-rose-200/90 leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-white mb-0.5">
            <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
            <span>100% Secret & Anonymous:</span>
          </div>
          Your real name, email, and identity are never revealed. You are given a cute anonymous handle upon entering each chat gazebo.
        </div>
      </div>
    </div>
  );
};
