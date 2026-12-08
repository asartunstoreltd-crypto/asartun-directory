import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';

// Remembers the phone numbers a customer has already bought for, ON THIS DEVICE and only for the
// logged-in customer (the storage key contains the user id, so a second customer using the same phone
// never sees them). Numbers are saved after a SUCCESSFUL purchase and are only ever SUGGESTED:
// nothing is filled into a form until the customer taps one.
const MAX_NUMBERS = 5;
const isPhone = value => typeof value === 'string' && /^0\d{10}$/.test(value);
const storageKey = (service, userId) => `asartun.recent-numbers.${service}.${userId}`;

function readList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter(isPhone))].slice(0, MAX_NUMBERS)
      : [];
  } catch {
    return [];
  }
}

function writeList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage full or blocked (private mode): the suggestion list is optional, so ignore.
  }
}

export function useRecentNumbers(service) {
  const [numbers, setNumbers] = useState([]);
  const keyRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    keyRef.current = null;
    setNumbers([]);

    // getSession reads the saved session locally (no network request).
    supabase.auth
      .getSession()
      .then(({ data }) => {
        const userId = data?.session?.user?.id;
        if (cancelled || !userId) return;
        keyRef.current = storageKey(service, userId);
        setNumbers(readList(keyRef.current));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [service]);

  // Most recent first, no duplicates, at most MAX_NUMBERS.
  const remember = useCallback(rawNumber => {
    const number = String(rawNumber || '').replace(/\D/g, '');
    if (!isPhone(number) || !keyRef.current) return;
    const next = [number, ...readList(keyRef.current).filter(item => item !== number)].slice(0, MAX_NUMBERS);
    writeList(keyRef.current, next);
    setNumbers(next);
  }, []);

  const forget = useCallback(number => {
    if (!keyRef.current) return;
    const next = readList(keyRef.current).filter(item => item !== number);
    writeList(keyRef.current, next);
    setNumbers(next);
  }, []);

  return { numbers, remember, forget };
}
