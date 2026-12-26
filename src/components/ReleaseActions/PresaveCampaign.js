import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaSpotify } from 'react-icons/fa';

const settleDelay = 2500;

export default function PresaveCampaign({ campaign, name, spotifyOverride }) {
  const frameRef = useRef(null);
  const readyAt = useRef(null);
  const disabled = useRef(false);
  const loadTimer = useRef(null);
  const measureRef = useRef(null);
  const [position, setPosition] = useState(null);
  const [initialPending, setInitialPending] = useState(Boolean(spotifyOverride));

  const disarm = useCallback(() => {
    disabled.current = true;
    clearTimeout(loadTimer.current);
    setPosition(null);
    setInitialPending(false);
  }, []);

  function handleLoad() {
    if (!spotifyOverride || disabled.current) return;
    if (readyAt.current !== null) {
      disarm();
      return;
    }
    // The provider loads its content after the iframe's load event.
    readyAt.current = Date.now() + settleDelay;
    loadTimer.current = setTimeout(() => measureRef.current?.(), settleDelay);
  }

  useEffect(() => {
    if (!spotifyOverride) return;
    const frame = frameRef.current;
    const mobile = window.matchMedia?.('(hover: none) and (pointer: coarse) and (max-width: 1024px)');
    const viewport = window.visualViewport;
    if (!frame || !mobile?.addEventListener || !window.ResizeObserver) {
      setInitialPending(false);
      return;
    }

    function measure() {
      if (disabled.current) return;
      const { width, height } = frame.getBoundingClientRect();
      const { layout } = spotifyOverride;
      const settled = readyAt.current !== null && Date.now() >= readyAt.current;
      const calibratedHeight = Math.abs(height - 750) <= 0.5 || Math.abs(height - 770) <= 0.5;
      const valid = settled && mobile.matches && document.visibilityState === 'visible' &&
        (!viewport || Math.abs(viewport.scale - 1) < 0.01) &&
        width >= layout.minWidth - 0.5 && width <= layout.maxWidth + 0.5 && calibratedHeight;

      if (settled) setInitialPending(false);
      setPosition(valid ? { top: width + layout.imageOffset, left: layout.inset, right: layout.inset, height: layout.height } : null);
    }

    let frameFocusTimer;
    let resumeFrame;
    function checkFrameFocus() {
      // Focus may transfer just after the parent loses focus.
      clearTimeout(frameFocusTimer);
      frameFocusTimer = setTimeout(() => {
        if (document.activeElement === frame) disarm();
      }, 0);
    }

    function resume() {
      measure();
      if (document.visibilityState === 'visible' && !disabled.current) {
        window.cancelAnimationFrame(resumeFrame);
        resumeFrame = window.requestAnimationFrame(measure);
      }
    }

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    measureRef.current = measure;
    mobile.addEventListener('change', measure);
    window.addEventListener('resize', measure);
    viewport?.addEventListener('resize', measure);
    window.addEventListener('blur', checkFrameFocus);
    window.addEventListener('focus', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    measure();

    return () => {
      measureRef.current = null;
      observer.disconnect();
      mobile.removeEventListener('change', measure);
      window.removeEventListener('resize', measure);
      viewport?.removeEventListener('resize', measure);
      window.removeEventListener('blur', checkFrameFocus);
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', resume);
      clearTimeout(frameFocusTimer);
      window.cancelAnimationFrame(resumeFrame);
    };
  }, [spotifyOverride, disarm]);

  useEffect(() => () => clearTimeout(loadTimer.current), []);

  const campaignClass = ['presave-campaign', spotifyOverride && 'presave-campaign--spotify-override',
    initialPending && 'presave-campaign--initial-pending'].filter(Boolean).join(' ');

  return (
    <section className={campaignClass} aria-labelledby="presave-title">
      <h1 id="presave-title" className="presave-visually-hidden">{name}</h1>
      {position && (
        <a className="presave-spotify-replacement" href={spotifyOverride.authorizationUrl}
          target="_blank" rel="noopener noreferrer" aria-label="Pre-save on Spotify (opens in a new tab)"
          style={position} onClick={event => event.currentTarget.focus({ preventScroll: true })}>
          <FaSpotify aria-hidden="true" focusable="false" />
          <span>Pre-save on Spotify</span>
        </a>
      )}
      <iframe ref={frameRef} title={`Pre-save ${name} on PUSH.fm`} src={campaign}
        allow="encrypted-media" loading="eager" onLoad={handleLoad}
        onFocus={spotifyOverride ? disarm : undefined} />
    </section>
  );
}
