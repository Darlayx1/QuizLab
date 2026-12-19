import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'quizlab_gemini_api_key';
const REMEMBER_KEY = 'quizlab_remember_api_key';

export function useLocalApiKey() {
  const [rememberKey, setRememberKey] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return false;
    }
  });

  const [storedKey, setStoredKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(REMEMBER_KEY, String(rememberKey));
      if (!rememberKey) {
        localStorage.removeItem(STORAGE_KEY);
      } else if (storedKey.trim()) {
        localStorage.setItem(STORAGE_KEY, storedKey.trim());
      }
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }, [rememberKey, storedKey]);

  const updateKey = useCallback(
    (nextKey: string) => {
      setStoredKey(nextKey);
      try {
        if (rememberKey && nextKey.trim()) {
          localStorage.setItem(STORAGE_KEY, nextKey.trim());
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore
      }
    },
    [rememberKey]
  );

  const clearKey = useCallback(() => {
    setStoredKey('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    apiKey: storedKey,
    rememberKey,
    setRememberKey,
    updateKey,
    clearKey,
  };
}
