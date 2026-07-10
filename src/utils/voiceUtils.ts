/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Utility functions for advanced Vietnamese Text-To-Speech (TTS) voice selection and prioritization.
 */

/**
 * Determines if a given voice is Vietnamese.
 */
export function isVietnameseVoice(v: SpeechSynthesisVoice): boolean {
  if (!v) return false;
  const lang = v.lang.toLowerCase().replace('_', '-');
  return lang.startsWith('vi');
}

/**
 * Determines if a voice is female based on name analysis and common conventions.
 */
export function isFemaleVoice(v: SpeechSynthesisVoice): boolean {
  if (!v) return false;
  
  const nameLower = v.name.toLowerCase();
  
  // Clean 'vietnam' / 'viet-nam' / 'viet nam' to avoid false male classification due to 'nam'
  const cleanName = nameLower
    .replace(/viet[- ]?nam/g, '')
    .replace(/việt[- ]?nam/g, '');
  
  // Specific indicators of male voices
  const isMale = cleanName.includes('male') || 
                 cleanName.includes('nam') || 
                 cleanName.includes('gmn') || 
                 cleanName.includes('minh') || 
                 cleanName.includes('duc') || 
                 cleanName.includes('hai') || 
                 cleanName.includes('quan') || 
                 cleanName.includes('dung') || 
                 cleanName.includes('hung') || 
                 cleanName.includes('cuong') || 
                 cleanName.includes('tuat') || 
                 cleanName.includes('phong') ||
                 cleanName.includes('bách') ||
                 cleanName.includes('mạnh') ||
                 cleanName.includes('thắng') ||
                 cleanName.includes('trung');
  
  if (isMale) return false;

  // Indicators of female voices
  const isFemale = cleanName.includes('female') || 
                   cleanName.includes('nữ') || 
                   cleanName.includes('nu') || 
                   cleanName.includes('gfm') || 
                   cleanName.includes('hoai') || 
                   cleanName.includes('lan') || 
                   cleanName.includes('linh') || 
                   cleanName.includes('mai') || 
                   cleanName.includes('vy') || 
                   cleanName.includes('chi') || 
                   cleanName.includes('an') || 
                   cleanName.includes('mi') || 
                   cleanName.includes('my') || 
                   cleanName.includes('trang') || 
                   cleanName.includes('ngoc') || 
                   cleanName.includes('nhung') || 
                   cleanName.includes('phuong') || 
                   cleanName.includes('thao') || 
                   cleanName.includes('van') || 
                   cleanName.includes('quynh') || 
                   cleanName.includes('huong') || 
                   cleanName.includes('ha') ||
                   cleanName.includes('diệp') ||
                   cleanName.includes('oanh') ||
                   cleanName.includes('bích') ||
                   cleanName.includes('tuyết') ||
                   cleanName.includes('kiều') ||
                   cleanName.includes('liên') ||
                   cleanName.includes('hạnh');
  
  return isFemale;
}

/**
 * Returns a score for Vietnamese voices based on user-defined priority levels.
 * Higher scores mean higher priority.
 * 
 * Priorities from highest (5) to lowest (1):
 * 1. Tiếng Việt + Female (General Vietnamese female) -> Score: 5
 * 2. Tiếng Việt + Natural -> Score: 4
 * 3. Tiếng Việt Neural Voice -> Score: 3
 * 4. Google Speech Services Female -> Score: 2
 * 5. Samsung Female Voice -> Score: 1
 */
export function getVoicePriorityScore(v: SpeechSynthesisVoice): number {
  if (!isVietnameseVoice(v)) return -1;
  
  const nameLower = v.name.toLowerCase();
  const uriLower = v.voiceURI.toLowerCase();
  
  // Check female status first
  const isFemale = isFemaleVoice(v);
  
  if (!isFemale) {
    // If it's a Vietnamese voice but male/neutral, we assign a very low score
    // because "Không được chọn Voice Male nếu còn Voice Female"
    return 0; 
  }

  const hasNatural = nameLower.includes('natural') || uriLower.includes('natural');
  const hasNeural = nameLower.includes('neural') || uriLower.includes('neural');
  const hasGoogle = nameLower.includes('google') || uriLower.includes('google') || uriLower.includes('gtts');
  const hasSamsung = nameLower.includes('samsung') || uriLower.includes('samsung') || nameLower.includes('samsung');

  // Priority 1: Tiếng Việt + Female (General female, non-specialized engine / non-natural / non-neural)
  if (!hasNatural && !hasNeural && !hasGoogle && !hasSamsung) {
    return 5;
  }
  
  // Priority 2: Tiếng Việt + Natural
  if (hasNatural) {
    return 4;
  }
  
  // Priority 3: Tiếng Việt Neural Voice
  if (hasNeural) {
    return 3;
  }
  
  // Priority 4: Google Speech Services Female
  if (hasGoogle) {
    return 2;
  }
  
  // Priority 5: Samsung Female Voice
  if (hasSamsung) {
    return 1;
  }

  return 0.5; // Generic female fallback
}

/**
 * Automatically selects the best Vietnamese female voice from the list of available voices.
 */
export function getBestVietnameseFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const viVoices = voices.filter(isVietnameseVoice);
  if (viVoices.length === 0) return null;

  const femaleVoices = viVoices.filter(isFemaleVoice);
  if (femaleVoices.length === 0) {
    // No female Vietnamese voices found
    return null;
  }

  // Sort by priority score descending
  const sorted = [...femaleVoices].sort((a, b) => {
    const scoreA = getVoicePriorityScore(a);
    const scoreB = getVoicePriorityScore(b);
    return scoreB - scoreA;
  });

  return sorted[0];
}

/**
 * Triggers the Android Text-to-Speech (TTS) Settings panel directly.
 */
export function openAndroidTtsSettings() {
  const ttsIntent = "intent:#Intent;action=com.android.settings.PTS_SETTINGS;category=android.intent.category.DEFAULT;end";
  const fallbackTtsIntent = "intent:#Intent;action=com.android.settings.TTS_SETTINGS;category=android.intent.category.DEFAULT;end";
  const generalSettingsIntent = "intent:#Intent;action=android.settings.SETTINGS;category=android.intent.category.DEFAULT;end";

  try {
    // Try opening via primary intent
    window.location.href = ttsIntent;
    
    // Fallback chain
    setTimeout(() => {
      window.location.href = fallbackTtsIntent;
    }, 800);

    setTimeout(() => {
      // If still nothing, try the general settings
      window.location.href = generalSettingsIntent;
    }, 1800);
  } catch (e) {
    console.error("Failed to open Android TTS settings via intent:", e);
    alert("Không thể mở trực tiếp phần Cài đặt. Sếp vui lòng vào Cài đặt hệ điều hành -> Hỗ trợ tiếp cận (Accessibility) -> Text-to-Speech để chỉnh sửa nhen!");
  }
}
