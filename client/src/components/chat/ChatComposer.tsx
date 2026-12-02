import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Smile, Sparkles, Gamepad2, Volume2, Plus } from 'lucide-react';
import { IconButton } from '../ui/index.js';

const EMOJI_CATEGORIES: Record<string, string[]> = {
  Smileys: ['😂', '😄', '😎', '🥳', '🤔', '😅', '🙌', '👍', '🫶', '✨', '🔥', '🎉'],
  'Campus & Chill': ['☕', '🍵', '🍜', '📚', '💻', '🎧', '🎮', '🏏', '🎬', '🌧️', '🍃', '⭐'],
  Reactions: ['💡', '🚀', '⚡', '🎶', '💬', '🏆', '🤝', '🫡', '🤩', '😴', '🤓', '🌈'],
};

interface ChatComposerProps {
  disabled: boolean;
  cooldownSeconds: number;
  onSend: (text: string) => void;
  onTyping: (isTyping: boolean) => void;
  onBreakIce: () => void;
  onOpenGames: () => void;
  onOpenSoundboard: () => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  disabled,
  cooldownSeconds,
  onSend,
  onTyping,
  onBreakIce,
  onOpenGames,
  onOpenSoundboard,
}) => {
  const [text, setText] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('Smileys');
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  // Mobile visualViewport keyboard docking
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const diff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(diff > 80 ? diff : 0);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const resizeTextarea = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 104)}px`; // max ~4 lines
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value.slice(0, 500);
    setText(val);
    resizeTextarea(e.target);

    onTyping(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => onTyping(false), 1400);
  };

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled || cooldownSeconds > 0) return;
    onSend(trimmed);
    setText('');
    onTyping(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const filteredEmojis = emojiSearch.trim()
    ? Object.values(EMOJI_CATEGORIES)
        .flat()
        .filter((em) => em.includes(emojiSearch.trim()))
    : EMOJI_CATEGORIES[activeCat] || [];

  const hasText = text.trim().length > 0;

  return (
    <div
      style={{ paddingBottom: keyboardOffset ? `${keyboardOffset}px` : undefined }}
      className="relative px-3 pb-3 pt-2 border-t border-white/20 dark:border-white/10"
    >
      {/* Quick-action chips */}
      <div className="flex items-center gap-1.5 mb-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={onBreakIce}
          className="glass-pill px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3 h-3 text-indigo-500" aria-hidden="true" />
          <span>Break the ice</span>
        </button>
        <button
          type="button"
          onClick={onOpenGames}
          className="glass-pill px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Gamepad2 className="w-3 h-3 text-indigo-500" aria-hidden="true" />
          <span>Play a game</span>
        </button>
        <button
          type="button"
          onClick={onOpenSoundboard}
          className="glass-pill px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Volume2 className="w-3 h-3 text-indigo-500" aria-hidden="true" />
          <span>Soundboard</span>
        </button>
      </div>

      {/* Glass Emoji Picker Popover */}
      <AnimatePresence>
        {showPicker && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-16 left-3 z-30 w-72 glass-strong rounded-card p-3 shadow-elevated"
          >
            <input
              type="text"
              value={emojiSearch}
              onChange={(e) => setEmojiSearch(e.target.value)}
              placeholder="Filter emojis..."
              className="w-full px-2.5 py-1.5 mb-2 text-xs rounded-control bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700"
            />
            <div className="flex gap-1 mb-2">
              {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCat(cat);
                    setEmojiSearch('');
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer ${
                    activeCat === cat
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {filteredEmojis.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setText((prev) => (prev + em).slice(0, 500));
                    setShowPicker(false);
                  }}
                  className="text-lg p-1.5 rounded-control hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Glass Input Bar */}
      <div className="glass rounded-2xl px-2.5 py-1.5 flex items-end gap-2">
        <IconButton
          label="Insert emoji"
          onClick={() => setShowPicker((v) => !v)}
          className="border-0 min-h-[40px] min-w-[40px]"
        >
          <Smile className="w-4 h-4" />
        </IconButton>

        <textarea
          ref={textareaRef}
          rows={1}
          aria-label="Message input"
          disabled={disabled || cooldownSeconds > 0}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          maxLength={500}
          placeholder={
            cooldownSeconds > 0
              ? `Cooldown active (${cooldownSeconds}s)...`
              : 'Write a message...'
          }
          className="flex-1 resize-none bg-transparent py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none max-h-[104px] disabled:opacity-50"
        />

        {text.length >= 380 && (
          <span
            className={`text-[10px] font-mono pb-2.5 ${
              text.length >= 480 ? 'text-red-500 font-semibold' : 'text-slate-400'
            }`}
          >
            {text.length}/500
          </span>
        )}

        <motion.button
          type="button"
          aria-label={hasText ? 'Send message' : 'Break the ice'}
          disabled={disabled || cooldownSeconds > 0}
          whileTap={{ scale: 0.92 }}
          onClick={hasText ? submit : onBreakIce}
          className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
            hasText
              ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
              : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70'
          }`}
        >
          {hasText ? <Send className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </motion.button>
      </div>
    </div>
  );
};
