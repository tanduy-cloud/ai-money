import { useState, useEffect, useRef } from 'react';

export type CharacterState = 
  | 'idle' 
  | 'thinking' 
  | 'speaking' 
  | 'happy' 
  | 'celebrate' 
  | 'warning' 
  | 'welcome';

interface UseCharacterStateProps {
  isTyping: boolean;
  isSpeaking: boolean;
  lastMessageContent: string | null;
  lastMessageRole: 'user' | 'assistant' | null;
}

export const useCharacterState = ({
  isTyping,
  isSpeaking,
  lastMessageContent,
  lastMessageRole
}: UseCharacterStateProps) => {
  const [characterState, setCharacterState] = useState<CharacterState>('welcome');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const welcomeFinished = useRef<boolean>(false);

  // Welcome state on mount
  useEffect(() => {
    setCharacterState('welcome');
    const timer = setTimeout(() => {
      welcomeFinished.current = true;
      setCharacterState('idle');
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!welcomeFinished.current) return; // Don't interrupt welcome

    if (timerRef.current) clearTimeout(timerRef.current);

    if (isTyping) {
      setCharacterState('thinking');
    } else if (isSpeaking) {
      setCharacterState('speaking');
    } else if (lastMessageRole === 'assistant' && lastMessageContent) {
      // Analyze content to determine emotion
      const content = lastMessageContent.toLowerCase();
      if (content.includes('chúc mừng') || content.includes('cột mốc') || content.includes('hoàn thành')) {
        setCharacterState('celebrate');
      } else if (content.includes('tuyệt vời') || content.includes('tự hào') || content.includes('tốt') || content.includes('giỏi')) {
        setCharacterState('happy');
      } else if (content.includes('vượt') || content.includes('quá ngân sách') || content.includes('nhiều rồi') || content.includes('hết tiền') || content.includes('cân đối')) {
        setCharacterState('warning');
      } else {
        setCharacterState('idle');
      }

      // Revert back to idle after a few seconds of showing emotion, unless speaking
      timerRef.current = setTimeout(() => {
        if (!isSpeaking) {
          setCharacterState('idle');
        }
      }, 5000);
    } else {
      setCharacterState('idle');
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isTyping, isSpeaking, lastMessageContent, lastMessageRole]);

  return { characterState };
};
