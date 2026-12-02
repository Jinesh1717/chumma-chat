import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Dices, ArrowRight, MessageSquare, Sun, Moon, ShieldCheck } from 'lucide-react';
import { AVATAR_LIST, generateFunnyNickname } from '../data/campusData.js';
import { UserSession } from '../types.js';
import { Button, Card, IconButton, Toast, Modal, Avatar } from './ui/index.js';
import { ThemeMode } from '../hooks/useTheme.js';

interface LandingEntranceProps {
  onAuthenticated: (session: UserSession) => void;
  turnstileSiteKey?: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  heroBackground?: React.ReactNode;
}

const API_BASE =
  typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:4000'
    : '';

export const LandingEntrance: React.FC<LandingEntranceProps> = ({
  onAuthenticated,
  turnstileSiteKey,
  theme,
  onToggleTheme,
  heroBackground,
}) => {
  const [nickname, setNickname] = useState(() => generateFunnyNickname());
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_LIST[0]);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const turnstileRef = useRef<HTMLDivElement | null>(null);

  // Load Cloudflare Turnstile script when siteKey is configured
  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;

    const renderWidget = () => {
      const ts = (window as any).turnstile;
      if (ts && turnstileRef.current) {
        ts.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          theme: theme === 'dark' ? 'dark' : 'light',
          callback: (token: string) => setTurnstileToken(token),
        });
      }
    };

    if ((window as any).turnstile) {
      renderWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, [turnstileSiteKey, theme]);

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const storedDeviceId =
        typeof window !== 'undefined' ? localStorage.getItem('chumma_device_id') : null;

      const res = await fetch(`${API_BASE}/api/session`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname.trim() || undefined,
          avatar: selectedAvatar.emoji,
          avatarColor: selectedAvatar.color,
          turnstileToken: turnstileToken || undefined,
          deviceId: storedDeviceId || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Unable to start session. Please try again.');
        return;
      }

      if (typeof window !== 'undefined' && data.data?.deviceId) {
        localStorage.setItem('chumma_device_id', data.data.deviceId);
      }

      onAuthenticated({
        sessionToken: data.data.sessionToken,
        deviceId: data.data.deviceId,
        pinSeed: data.data.pinSeed,
        pseudonym: data.data.pseudonym,
        avatarColor: data.data.avatarColor,
        avatarEmoji: data.data.avatarEmoji || selectedAvatar.emoji,
      });
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center p-4 overflow-hidden">
      {/* Optional 3D / 2D Idukki Map Hero Background */}
      {heroBackground && (
        <div className="fixed inset-0 z-0">{heroBackground}</div>
      )}

      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <IconButton
          label="Rules and privacy"
          onClick={() => setShowRulesModal(true)}
        >
          <ShieldCheck className="w-4 h-4" />
        </IconButton>
        <IconButton
          label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </IconButton>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
          {/* Logo & Tagline */}
          <div className="flex flex-col items-center text-center mb-5">
            <motion.div layoutId="user-avatar" className="mb-3">
              <Avatar emoji={selectedAvatar.emoji} label="Selected avatar" size="lg" />
            </motion.div>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Chumma Chat
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Just chat. Anonymous 1-to-1 chat and mini-games.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4">
              <Toast variant="danger" title="Could not enter" message={errorMsg} />
            </div>
          )}

          <form onSubmit={handleEnter} className="space-y-4">
            {/* Avatar Picker */}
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
                      className={`aspect-square rounded-control flex items-center justify-center text-lg border transition-all duration-150 cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-600 ring-2 ring-indigo-600/30 scale-105'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span aria-hidden="true">{av.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nickname */}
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

            {turnstileSiteKey && <div ref={turnstileRef} className="flex justify-center" />}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              <span>Enter</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 underline cursor-pointer"
              >
                Community Rules &amp; Privacy
              </button>
            </div>
          </form>
        </Card>
      </motion.div>

      <Modal
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        title="Rules & Privacy"
      >
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p>
            <strong>No accounts, no emails:</strong> Chumma Chat never asks for your name, email, or phone number.
          </p>
          <p>
            <strong>What we store:</strong> A random device ID cookie and a salted hash of your IP address in memory to enforce rate limits and bans. Report transcripts (last 10 messages) are kept for 7 days and purged automatically.
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Be kind and respectful.</li>
            <li>Never share or ask for personal info, gender, phone numbers, or social handles.</li>
            <li>Sexual, explicit, or harassing content results in immediate termination and bans.</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};
