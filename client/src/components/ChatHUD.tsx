import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Heart,
  X,
  Minimize2,
  Maximize2,
  AlertOctagon,
  FastForward,
  ShieldAlert,
  Smile,
  ShieldCheck,
  Clock,
  Sparkles,
  MessageCircleHeart
} from 'lucide-react';
import { ChatMessage, MatchData, ModerationWarning } from '../types.js';

interface ChatHUDProps {
  inQueue: boolean;
  matchData: MatchData | null;
  messages: ChatMessage[];
  partnerTyping: boolean;
  moderationWarning: ModerationWarning | null;
  cooldownSeconds: number;
  onSendMessage: (text: string) => void;
  onSendTyping: (isTyping: boolean) => void;
  onSkipPartner: () => void;
  onReportAndBlock: (reason: string) => void;
  onLeaveChatOrQueue: () => void;
}

const LOVE_EMOJIS = ['❤️', '💖', '💌', '🌹', '✨', '🍫', '🥰', '🧸', '🏎️', '👀'];

export const ChatHUD: React.FC<ChatHUDProps> = ({
  inQueue,
  matchData,
  messages,
  partnerTyping,
  moderationWarning,
  cooldownSeconds,
  onSendMessage,
  onSendTyping,
  onSkipPartner,
  onReportAndBlock,
  onLeaveChatOrQueue
}) => {
  const [inputText, setInputText] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate behavior or community guidelines violation');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, 500);
    setInputText(val);

    onSendTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      onSendTyping(false);
    }, 1500);
  };

  const handleSend = () => {
    if (!inputText.trim() || cooldownSeconds > 0) return;
    onSendMessage(inputText.trim());
    setInputText('');
    onSendTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  // 1. Radar Screen: Heart Sonar
  if (inQueue && !matchData) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-auto bg-slate-950/70 backdrop-blur-md">
        <div className="glass-panel-love p-8 rounded-3xl max-w-sm w-full text-center relative border border-rose-300/35 shadow-2xl">
          {/* Heart Sonar Animation */}
          <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-rose-500/40 animate-ping" />
            <div className="absolute inset-3 rounded-full border border-rose-400/50 animate-pulse" />
            <div className="absolute inset-8 rounded-full border border-rose-300/40" />

            <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-600 to-red-500 border border-white/40 flex items-center justify-center text-white shadow-xl shadow-rose-600/40 animate-heartbeat">
              <Heart className="w-8 h-8 fill-white" />
            </div>
          </div>

          <h3 className="text-lg font-black text-white mb-1">Cupid's Radar Scanning</h3>
          <p className="text-xs text-rose-200/90 mb-6 leading-relaxed font-medium">
            Searching for an anonymous peer from your campus... Drive your toy car through the rose gardens while waiting!
          </p>

          <button
            onClick={onLeaveChatOrQueue}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 border border-rose-300/30 text-rose-100 transition-colors cursor-pointer"
          >
            Cancel & Return to Campus
          </button>
        </div>
      </div>
    );
  }

  if (!matchData) return null;

  // 2. Active Chat HUD (Red & White Romantic Glassmorphism)
  return (
    <>
      <div
        className={`fixed z-30 transition-all duration-300 pointer-events-auto ${
          isMinimized
            ? 'bottom-6 right-6 w-80'
            : 'top-16 bottom-6 right-6 w-full max-w-md md:w-[420px]'
        }`}
      >
        <div className="h-full flex flex-col glass-panel-love rounded-3xl border border-rose-300/35 shadow-2xl overflow-hidden">
          {/* Top Bar: Peer Profile in Romantic Red & White */}
          <div className="px-5 py-4 border-b border-rose-400/20 bg-rose-950/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white text-xs shadow-lg shadow-rose-600/30 shrink-0 ring-2 ring-white/40"
                style={{ backgroundColor: matchData.partnerColor }}
              >
                <Heart className="w-5 h-5 fill-white text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm text-white truncate">
                    {matchData.partnerPseudonym}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-500/25 text-rose-200 border border-rose-400/40 shrink-0 font-bold">
                    <ShieldCheck className="w-2.5 h-2.5" />
                    Verified
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-rose-200/90 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                  <span>Anonymous Campus Peer</span>
                  {matchData.partnerZone && (
                    <span className="text-white truncate">• {matchData.partnerZone}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                title={isMinimized ? 'Expand Chat' : 'Minimize'}
                className="p-1.5 rounded-lg hover:bg-white/10 text-rose-300 hover:text-white transition-colors cursor-pointer"
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={onLeaveChatOrQueue}
                title="Leave Chat"
                className="p-1.5 rounded-lg hover:bg-white/10 text-rose-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Expanded Content */}
          {!isMinimized && (
            <>
              {/* Safety Action Toolbar */}
              <div className="px-5 py-2.5 bg-black/25 border-b border-rose-400/15 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {/* Skip / Next Match */}
                  <button
                    onClick={onSkipPartner}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-bold transition-all hover:scale-[1.02] shadow-sm cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>Next Match (ESC)</span>
                  </button>

                  {/* Report & Block */}
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-rose-300/30 text-rose-200 font-medium transition-all cursor-pointer"
                  >
                    <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                    <span>Report & Block</span>
                  </button>
                </div>

                <div className="text-[10px] text-rose-300/70 font-mono hidden sm:block">
                  Esc to Next
                </div>
              </div>

              {/* Moderation Warning Toast Alert */}
              {moderationWarning && (
                <div className="mx-4 mt-3 p-3 rounded-2xl bg-red-950/80 border border-red-400/50 text-red-100 text-xs animate-shake">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-200">Campus Love Guidelines</p>
                      <p className="text-rose-100 mt-0.5 leading-relaxed">{moderationWarning.message}</p>
                      {moderationWarning.infractionCount && moderationWarning.infractionCount > 0 && (
                        <p className="text-[11px] text-rose-300 font-semibold mt-1">
                          Infraction notice: {moderationWarning.infractionCount}/3 (3 strikes triggers a 30s pause).
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {/* Initial Notice */}
                <div className="p-3.5 rounded-2xl bg-white/10 border border-rose-300/20 text-center text-xs text-rose-200">
                  <div className="flex items-center justify-center gap-1.5 text-white font-bold mb-1">
                    <MessageCircleHeart className="w-4 h-4 text-rose-400" />
                    <span>Connected with an Anonymous Campus Sweetheart</span>
                  </div>
                  <p className="text-rose-200/80">
                    Keep it respectful, anonymous, and fun. Gender queries, phone numbers, and social handles are strictly prohibited.
                  </p>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-rose-300">
                      <span className="font-bold text-white">
                        {msg.isSelf ? 'You' : msg.senderPseudonym}
                      </span>
                      <span>•</span>
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words shadow-lg ${
                        msg.isSelf
                          ? 'bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white rounded-tr-none shadow-rose-950/40'
                          : 'bg-white text-rose-950 font-medium rounded-tl-none shadow-rose-950/20 border border-rose-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}

                {/* Partner Typing Bubble */}
                {partnerTyping && (
                  <div className="flex items-center gap-2 text-xs text-rose-200 italic px-2 py-1">
                    <Heart className="w-3 h-3 fill-rose-400 text-rose-400 animate-pulse" />
                    <span>{matchData.partnerPseudonym} is typing...</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Cooldown Lock Screen */}
              {cooldownSeconds > 0 && (
                <div className="p-3 bg-red-950/80 border-t border-red-500/40 text-center text-xs text-rose-100 flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4 text-rose-300 animate-spin" />
                  <span>
                    Cooldown active: Messaging paused for <strong>{cooldownSeconds}s</strong> due to repeated community policy infractions.
                  </span>
                </div>
              )}

              {/* Romantic Emoji Bar */}
              {showEmojiPicker && (
                <div className="px-4 py-2 bg-rose-950/90 border-t border-rose-300/20 flex items-center gap-2 overflow-x-auto">
                  {LOVE_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        setInputText((prev) => (prev + emoji).slice(0, 500));
                        setShowEmojiPicker(false);
                      }}
                      className="text-lg p-1 hover:scale-130 transition-transform cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Bar in Romantic Red & White */}
              <div className="p-3 border-t border-rose-300/20 bg-rose-950/80">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    type="button"
                    title="Insert Love Emoji"
                    className="p-2 rounded-xl text-rose-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={
                        cooldownSeconds > 0
                          ? `Cooldown active (${cooldownSeconds}s)...`
                          : 'Send an anonymous sweet message...'
                      }
                      value={inputText}
                      disabled={cooldownSeconds > 0}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      maxLength={500}
                      className="w-full px-4 py-2.5 text-sm rounded-xl glass-input-love text-white placeholder-rose-300/50 focus:outline-none transition-all disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-2.5 text-[10px] text-rose-400 font-mono">
                      {inputText.length}/500
                    </span>
                  </div>

                  <button
                    onClick={handleSend}
                    disabled={!inputText.trim() || cooldownSeconds > 0}
                    className="p-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-bold transition-all disabled:opacity-30 disabled:hover:scale-100 hover:scale-105 shadow-md shadow-rose-600/30 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Minimized Bar */}
          {isMinimized && (
            <div className="p-3 bg-rose-950/80 flex items-center justify-between text-xs">
              <span className="text-rose-200 truncate">
                {messages.length > 0
                  ? messages[messages.length - 1].text
                  : 'Chatting with campus sweetheart'}
              </span>
              <button
                onClick={() => setIsMinimized(false)}
                className="px-3 py-1 rounded-lg bg-rose-500/30 text-white font-bold hover:bg-rose-500/40 transition-colors cursor-pointer"
              >
                Expand
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md pointer-events-auto">
          <div className="glass-panel-love p-6 rounded-3xl max-w-sm w-full border border-red-500/40 text-rose-50 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-500/40 text-red-400 flex items-center justify-center mx-auto mb-4">
              <AlertOctagon className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-center text-white mb-1">
              Report & Block Stranger
            </h3>
            <p className="text-xs text-rose-200 text-center mb-4 leading-relaxed font-medium">
              This will immediately terminate the room, record an incident report for moderators, and guarantee you are <strong className="text-white">never paired together again</strong>.
            </p>

            <div className="mb-4">
              <label className="block text-xs font-bold text-rose-300 mb-1.5">
                Reason for Report
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl glass-input-love text-white focus:outline-none"
              >
                <option value="Inappropriate behavior or harassment" className="bg-rose-950 text-white">
                  Inappropriate behavior or harassment
                </option>
                <option value="Attempted contact detail or social handle solicitation" className="bg-rose-950 text-white">
                  Attempted contact / social handle solicitation
                </option>
                <option value="Demographic or gender interrogation" className="bg-rose-950 text-white">
                  Demographic or gender interrogation
                </option>
                <option value="Spam or malicious links" className="bg-rose-950 text-white">
                  Spam or malicious links
                </option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowReportModal(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  onReportAndBlock(reportReason);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-xs font-bold text-white shadow-lg shadow-red-600/30 transition-colors cursor-pointer"
              >
                Block & Terminate
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
