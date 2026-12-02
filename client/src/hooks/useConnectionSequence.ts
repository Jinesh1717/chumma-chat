import { useState, useEffect, useRef, useCallback } from 'react';
import { sounds } from '../audio/soundEngine.js';

export type ConnectionPhase =
  | 'idle'
  | 'queue'
  | 'matched'
  | 'linking'
  | 'diving'
  | 'chat'
  | 'ended';

export function nextSequencePhase(current: ConnectionPhase): ConnectionPhase {
  switch (current) {
    case 'matched':
      return 'linking';
    case 'linking':
      return 'diving';
    case 'diving':
      return 'chat';
    case 'ended':
      return 'idle';
    default:
      return current;
  }
}

export function useConnectionSequence(reduceEffects: boolean) {
  const [phase, setPhase] = useState<ConnectionPhase>('idle');
  const [hasMatchedOnce, setHasMatchedOnce] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const enterQueue = useCallback(() => {
    clearTimers();
    setPhase('queue');
  }, [clearTimers]);

  const cancelQueue = useCallback(() => {
    clearTimers();
    setPhase('idle');
  }, [clearTimers]);

  const startMatchSequence = useCallback(() => {
    clearTimers();

    if (reduceEffects) {
      sounds.playChime();
      setHasMatchedOnce(true);
      setPhase('chat');
      return;
    }

    const isFirst = !hasMatchedOnce;
    setHasMatchedOnce(true);
    setPhase('matched');
    sounds.playChime();

    // ~3.5s first match, ~1.8s subsequent matches
    const tMatched = isFirst ? 550 : 280;
    const tLinking = isFirst ? 1400 : 850;
    const tDiving = isFirst ? 950 : 600;

    const id1 = window.setTimeout(() => {
      setPhase('linking');
    }, tMatched);

    const id2 = window.setTimeout(() => {
      sounds.playLinkClick();
      setPhase('diving');
      sounds.playWhoosh();
    }, tMatched + tLinking);

    const id3 = window.setTimeout(() => {
      setPhase('chat');
    }, tMatched + tLinking + tDiving);

    timersRef.current.push(id1, id2, id3);
  }, [clearTimers, hasMatchedOnce, reduceEffects]);

  const skipToChat = useCallback(() => {
    clearTimers();
    setPhase((prev) =>
      prev === 'matched' || prev === 'linking' || prev === 'diving' ? 'chat' : prev
    );
  }, [clearTimers]);

  const endChat = useCallback(() => {
    clearTimers();
    sounds.playWhoosh();
    setPhase('ended');
    const id = window.setTimeout(() => setPhase('idle'), 350);
    timersRef.current.push(id);
  }, [clearTimers]);

  return {
    phase,
    enterQueue,
    cancelQueue,
    startMatchSequence,
    skipToChat,
    endChat,
  };
}
