import { useState, useCallback } from 'react';
import { UI_TRANSLATIONS } from '../lib/translations';

export const useTranslate = (selectedLanguage: string) => {
  // Use a local cache for dynamic strings that might repeat, 
  // but we won't populate it via AI anymore for UI labels.
  const [cache] = useState<Record<string, string>>({});

  const t = useCallback(async (text: string) => {
    if (!text || !selectedLanguage || selectedLanguage === "English") return text;
    
    // 1. Check static dictionary (MANDATORY for UI Labels)
    const dict = UI_TRANSLATIONS[selectedLanguage];
    if (dict && dict[text]) {
      return dict[text];
    }

    // 2. Check local hook cache
    const cacheKey = `${selectedLanguage}:${text}`;
    if (cache[cacheKey]) return cache[cacheKey];

    // 3. REMOVED AI FOR UI TRANSLATION
    // We strictly follow the rule: Do NOT use Gemini for Buttons, Labels, Navigation text.
    // If it's not in our static map, we just return the original text to save API quota.
    // This will prevent hundreds of unnecessary calls.
    
    return text;
  }, [selectedLanguage, cache]);

  return t;
};
