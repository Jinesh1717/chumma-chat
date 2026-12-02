import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, CheckCheck, SmilePlus } from 'lucide-react';
import { ChatMessage } from '../../types.js';

const REACTION_OPTIONS = ['👍', '😂', '🔥', '🎉', '🙌'] as const;

function isSmallEmojiOnly(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 14) return false;
  // Match 1 to 3 emojis with optional whitespace
  const withoutSpaces = trimmed.replace(/\s+/g, '');
  const emojiRegex = /^[\p{Extended_Pictographic}\uFE0F\u200D]{1,12}$/u;
  const hasAscii = /[a-zA-Z0-9]/.test(withoutSpaces);
  if (hasAscii || !emojiRegex.test(withoutSpaces)) return false;
  const SegmenterCtor = (Intl as unknown as { Segmenter?: new () => { segment: (s: string) => Iterable<unknown> } }).Segmenter;
  const count = SegmenterCtor
    ? Array.from(new SegmenterCtor().segment(withoutSpaces)).length
    : Array.from(withoutSpaces).length;
  return count >= 1 && count <= 3;
}

interface MessageRowProps {
  msg: ChatMessage;
  isGrouped: boolean;
  onReact: (messageId: string, emoji: string) => void;
  onSkipIcebreaker?: () => void;
}

export const MessageRow: React.FC<MessageRowProps> = React.memo(
  ({ msg, isGrouped, onReact, onSkipIcebreaker }) => {
    const [showMeta, setShowMeta] = useState(false);
    const [showReactBar, setShowReactBar] = useState(false);
    const longPressTimer = useRef<number | null>(null);

    if (msg.isSystem) {
      return (
        <div className="flex justify-center py-1.5">
          <span className="glass-pill px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {msg.text}
          </span>
        </div>
      );
    }

    const emojiOnly = !msg.isIcebreaker && isSmallEmojiOnly(msg.text);
    const reactions = Object.entries(msg.reactions || {}).filter(([, count]) => count > 0);

    const handleTouchStart = () => {
      longPressTimer.current = window.setTimeout(() => {
        setShowReactBar(true);
      }, 420);
    };

    const handleTouchEnd = () => {
      if (longPressTimer.current) {
        window.clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 8, scale: msg.isSelf ? 0.94 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 440, damping: 28 }}
        className={`group flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'} ${
          isGrouped ? 'mt-0.5' : 'mt-3'
        }`}
      >
        {!isGrouped && (
          <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {msg.isSelf ? 'You' : msg.senderPseudonym}
            </span>
          </div>
        )}

        <div className={`relative flex items-center gap-1.5 max-w-[82%] ${msg.isSelf ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            onClick={() => setShowMeta((v) => !v)}
            onDoubleClick={() => setShowReactBar((v) => !v)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`px-3.5 py-2 text-sm leading-relaxed break-words cursor-pointer select-text transition-transform duration-150 ${
              emojiOnly
                ? 'bg-transparent text-3xl px-1 py-0.5 animate-bounce [animation-iteration-count:1]'
                : msg.isIcebreaker
                ? 'bg-amber-50/90 dark:bg-amber-950/70 border border-amber-300/70 dark:border-amber-700/70 text-amber-950 dark:text-amber-100 rounded-2xl'
                : msg.isSelf
                ? `bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-sm ${
                    isGrouped ? 'rounded-2xl rounded-tr-sm' : 'rounded-2xl rounded-br-sm'
                  }`
                : `bg-white/85 dark:bg-slate-800/85 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 shadow-sm ${
                    isGrouped ? 'rounded-2xl rounded-tl-sm' : 'rounded-2xl rounded-bl-sm'
                  }`
            }`}
          >
            <span>{msg.text}</span>
            {msg.isIcebreaker && onSkipIcebreaker && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSkipIcebreaker();
                }}
                className="block mt-1 text-xs font-semibold underline opacity-80 hover:opacity-100 cursor-pointer"
              >
                Skip this icebreaker
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label="React to message"
            onClick={() => setShowReactBar((v) => !v)}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-full text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-opacity cursor-pointer"
          >
            <SmilePlus className="w-3.5 h-3.5" />
          </button>

          <AnimatePresence>
            {showReactBar && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.14 }}
                className={`absolute -top-9 z-20 glass-strong px-2 py-1 rounded-full flex items-center gap-1 shadow-elevated ${
                  msg.isSelf ? 'right-0' : 'left-0'
                }`}
              >
                {REACTION_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onReact(msg.id, emoji);
                      setShowReactBar(false);
                    }}
                    className="text-sm px-1 hover:scale-125 transition-transform cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Reactions Row */}
        {reactions.length > 0 && (
          <div className="flex items-center gap-1 mt-1 px-1">
            {reactions.map(([emoji, count]) => (
              <motion.button
                key={emoji}
                type="button"
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                onClick={() => onReact(msg.id, emoji)}
                className="glass-pill px-2 py-0.5 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="font-semibold text-slate-700 dark:text-slate-200">{count}</span>}
              </motion.button>
            ))}
          </div>
        )}

        {/* Subtle timestamp + delivery check */}
        <div
          className={`flex items-center gap-1 mt-0.5 px-1 text-[10px] text-slate-400 transition-opacity ${
            showMeta ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <span>
            {new Date(msg.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
          {msg.isSelf && (
            msg.status === 'sending' ? (
              <Check className="w-3 h-3 text-slate-400" aria-label="Sending" />
            ) : (
              <CheckCheck className="w-3 h-3 text-indigo-500" aria-label="Delivered" />
            )
          )}
        </div>
      </motion.div>
    );
  }
);
