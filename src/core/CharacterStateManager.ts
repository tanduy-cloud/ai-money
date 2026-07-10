export type CharacterState = 
  | 'idle' 
  | 'thinking' 
  | 'speaking' 
  | 'happy' 
  | 'celebrate' 
  | 'warning' 
  | 'welcome';

type StateChangeListener = (newState: CharacterState) => void;

export class CharacterStateManager {
  private static instance: CharacterStateManager;
  private currentState: CharacterState = 'idle';
  private listeners: Set<StateChangeListener> = new Set();
  private stateTimer: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): CharacterStateManager {
    if (!CharacterStateManager.instance) {
      CharacterStateManager.instance = new CharacterStateManager();
    }
    return CharacterStateManager.instance;
  }

  public getState(): CharacterState {
    return this.currentState;
  }

  public setState(newState: CharacterState, durationMs?: number) {
    if (this.currentState === newState) return;
    
    this.currentState = newState;
    this.notifyListeners();

    if (this.stateTimer) {
      clearTimeout(this.stateTimer);
      this.stateTimer = null;
    }

    if (durationMs) {
      this.stateTimer = setTimeout(() => {
        this.setState('idle');
      }, durationMs);
    }
  }

  public subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.currentState));
  }
}
