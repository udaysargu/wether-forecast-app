import { useState, useEffect } from 'react';

// Persist state to localStorage with a key
export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (e) {
      // Optionally log error: console.error(e);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Optionally log error: console.error(e);
    }
  }, [key, value]);

  return [value, setValue];
}