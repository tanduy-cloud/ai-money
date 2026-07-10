import { NamiPersona } from '../types';

export class ThemeManager {
  private static instance: ThemeManager;
  
  private readonly backgrounds: Record<NamiPersona, string> = {
    cute: '/src/assets/images/nami_cute_theme_1783632482226.jpg',
    playful: '/src/assets/images/nami_playful_theme_1783632497357.jpg',
    humorous: '/src/assets/images/nami_humorous_theme_1783632511036.jpg',
    serious: '/src/assets/images/nami_serious_theme_1783632523563.jpg'
  };

  private constructor() {}

  public static getInstance(): ThemeManager {
    if (!ThemeManager.instance) {
      ThemeManager.instance = new ThemeManager();
    }
    return ThemeManager.instance;
  }

  public getBackgroundForPersona(persona: NamiPersona): string {
    return this.backgrounds[persona] || this.backgrounds.cute;
  }
}

export const themeManager = ThemeManager.getInstance();
