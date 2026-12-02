import React, { useRef, useState, useEffect, useMemo } from 'react';
import { ArrowDown } from 'lucide-react';
import { ChatMessage } from '../../types.js';
import { MessageRow } from './MessageRow.js';
import { Avatar } from '../ui/index.js';
import { CAMPUS_ICEBREAKERS } from '../../data/campusData.js';

interface ChatThreadProps {
  messages: ChatMessage[];
  partnerPseudonym: string;
  partnerEmoji?: string;
  partnerTyping: boolean;
  onReact: (messageId: string, emoji: string) => void;
  onSendIcebreaker: (question: string) => void;
}

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  partnerPseudonym,
  partnerEmoji,
  partnerTyping,
  onReact,
  onSendIcebreaker,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [hasUnread, setHasUnread] = useState(false);

  const suggestedIcebreakers = useMemo(() => CAMPUS_ICEBREAKERS.slice(0, 3), []);

  // Window list if > 300 messages to keep DOM fast
  const visibleMessages = useMemo(
    () => (messages.length > 300 ? messages.slice(-300) : messages),
    [messages]
  );

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
    setAtBottom(nearBottom);
    if (nearBottom) setHasUnread(false);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (atBottom) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else if (messages.length > 0) {
      setHasUnread(true);
    }
  }, [messages.length, partnerTyping, atBottom]);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setHasUnread(false);
  };

  const handleSkipIcebreaker = () => {
    const q = CAMPUS_ICEBREAKERS[Math.floor(Math.random() * CAMPUS_ICEBREAKERS.length)];
    onSendIcebreaker(q);
  };

  return (
    <div className="relative flex-1 overflow-hidden flex flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-1"
      >
        {/* System Connected Divider */}
        <div className="flex justify-center my-2">
          <span className="glass-pill px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Today • You&apos;re connected
          </span>
        </div>

        {/* Empty State + 3 Suggested Icebreaker Chips */}
        {visibleMessages.length === 0 && (
          <div className="py-6 text-center space-y-4 max-w-md mx-auto">
            <div className="text-3xl animate-bounce" aria-hidden="true">
              👋
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Say hi to {partnerPseudonym}!
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pick an icebreaker or write your own message below.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {suggestedIcebreakers.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSendIcebreaker(q)}
                  className="glass px-3.5 py-2 rounded-2xl text-xs text-left text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
                >
                  💬 {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {visibleMessages.map((msg, idx) => {
          const prev = visibleMessages[idx - 1];
          const isGrouped = Boolean(
            prev &&
              prev.isSelf === msg.isSelf &&
              prev.senderPseudonym === msg.senderPseudonym &&
              !msg.isSystem &&
              !prev.isSystem &&
              msg.timestamp - prev.timestamp < 60_000
          );

          return (
            <MessageRow
              key={msg.id}
              msg={msg}
              isGrouped={isGrouped}
              onReact={onReact}
              onSkipIcebreaker={msg.isIcebreaker ? handleSkipIcebreaker : undefined}
            />
          );
        })}

        {/* Typing Indicator with Partner Avatar */}
        {partnerTyping && (
          <div className="flex items-center gap-2 pt-2">
            <Avatar emoji={partnerEmoji || '🦉'} size="sm" />
            <div className="bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
            </div>
          </div>
        )}
      </div>

      {/* "New messages" pill when scrolled up */}
      {hasUnread && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 glass-strong px-3 py-1 rounded-full text-xs font-semibold text-indigo-600 dark:text-indigo-400 shadow-elevated flex items-center gap-1 cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>New messages</span>
        </button>
      )}
    </div>
  );
};
