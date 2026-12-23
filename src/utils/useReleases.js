import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore/lite';
import { db } from '../firebase';
import { getReleaseTime } from './releases';

export default function useReleases() {
  const [releases, setReleases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let cancelled = false;
    let fetching = false;
    async function refresh() {
      if (cancelled || fetching) return;
      fetching = true;
      try {
        const snapshot = await getDocs(collection(db, 'releases'));
        if (!cancelled) {
          const next = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
          // Preserve the catalog identity across identical reads, including the GSAP stack.
          setReleases(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        fetching = false;
        if (!cancelled) setIsLoading(false);
      }
    }
    function resume() {
      if (!document.hidden) {
        setNow(Date.now());
        refresh();
      }
    }
    refresh();
    const interval = setInterval(resume, 60000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
    };
  }, []);

  useEffect(() => {
    const current = Date.now();
    const nextRelease = Math.min(...releases.map(release => getReleaseTime(release.release_date)).filter(time => time > current));
    const timer = setTimeout(() => setNow(Date.now()), Math.min(60000, Math.max(0, nextRelease - current)));
    // A refresh may arrive after the exact release boundary.
    if (current !== now && releases.some(release => getReleaseTime(release.release_date) > now && getReleaseTime(release.release_date) <= current)) setNow(current);
    return () => clearTimeout(timer);
  }, [releases, now]);

  return { releases, isLoading, error, now };
}
