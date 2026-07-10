import { CharacterStateManager } from './CharacterStateManager';

export class EmotionController {
  private stateManager = CharacterStateManager.getInstance();

  public handleTypingStarted() {
    this.stateManager.setState('thinking');
  }

  public handleTypingStopped() {
    if (this.stateManager.getState() === 'thinking') {
      this.stateManager.setState('idle');
    }
  }

  public handleSpeakingStarted() {
    this.stateManager.setState('speaking');
  }

  public handleSpeakingStopped() {
    if (this.stateManager.getState() === 'speaking') {
      this.stateManager.setState('idle');
    }
  }

  public analyzeAndReactToMessage(content: string, isUser: boolean) {
    const text = content.toLowerCase();
    
    if (isUser) {
      // Reacting to user's message directly if needed, but mostly we react to AI's response
      return;
    }

    // React to Assistant's message
    if (text.includes('chúc mừng') || text.includes('cột mốc') || text.includes('hoàn thành')) {
      this.stateManager.setState('celebrate', 5000);
    } else if (text.includes('tuyệt vời') || text.includes('tự hào') || text.includes('tốt') || text.includes('giỏi')) {
      this.stateManager.setState('happy', 4000);
    } else if (text.includes('vượt') || text.includes('quá ngân sách') || text.includes('nhiều rồi') || text.includes('hết tiền') || text.includes('cân đối')) {
      this.stateManager.setState('warning', 5000);
    } else if (text.includes('chào')) {
       // Only trigger welcome if we're not already doing something else important
       if (this.stateManager.getState() === 'idle') {
           this.stateManager.setState('welcome', 4000);
       }
    } else {
      // Default fallback
      if (this.stateManager.getState() !== 'speaking' && this.stateManager.getState() !== 'thinking') {
         this.stateManager.setState('idle');
      }
    }
  }

  public triggerWelcome() {
    this.stateManager.setState('welcome', 4000);
  }
}

export const emotionController = new EmotionController();
