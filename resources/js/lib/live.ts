import {useEffect, useRef, useState} from 'react';

/**
 * A list that refreshes itself every 15 seconds while the tab is visible (spec 02 section 3). It reads a small JSON address
 * with plain fetch, so a failed poll never opens the "page did not open" toast of a navigation: the page keeps what it has,
 * counts the misses and lets the screen say "Koneksi terputus" after three in a row. `stamp` changes when Inertia hands
 * the page fresh props, which then replace what the poll fetched.
 */
export function useLive<T>(url: string, initial: T, stamp: string, every = 15000) {
  const [data, setData] = useState<T>(initial);
  const [failures, setFailures] = useState(0);
  const [lastGood, setLastGood] = useState(() => new Date().toISOString());
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    setData(initial);
    setFailures(0);
    setLastGood(new Date().toISOString());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the stamp is the identity of the props
  }, [stamp]);

  const poll = async () => {
    setBusy(true);
    try {
      const response = await fetch(url, {headers: {Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest'}, credentials: 'same-origin'});
      if (response.status === 401 || response.status === 419) {
        window.location.reload();
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const next = (await response.json()) as T;
      if (alive.current) {
        setData(next);
        setFailures(0);
        setLastGood(new Date().toISOString());
      }
    } catch {
      if (alive.current) setFailures((n) => n + 1);
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  useEffect(() => {
    alive.current = true;
    const tick = () => {
      if (document.visibilityState === 'visible') void poll();
    };
    const timer = window.setInterval(tick, every);
    document.addEventListener('visibilitychange', tick);
    return () => {
      alive.current = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per address
  }, [url]);

  return {data, failures, lastGood, busy, poll};
}
