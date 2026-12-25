import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaSpotify } from 'react-icons/fa';

export default function PresaveCampaign({ campaign, name, prototype }) {
  const frameRef = useRef(null);
  const loaded = useRef(false);
  const disabled = useRef(false);
  const loadTimer = useRef(null);
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState(null);

  const disarm = useCallback(() => {
    disabled.current = true;
    clearTimeout(loadTimer.current);
    setPosition(null);
    setReady(false);
  }, []);

  function handleLoad() {
    if (!prototype || disabled.current) return;
    if (loaded.current) {
      disarm();
      return;
    }
    loaded.current = true;
    // Allow the provider's initial page layout to settle before the local test.
    // This delay cannot prove the state of a cross-origin document.
    loadTimer.current = setTimeout(() => setReady(true), 2500);
  }

  useEffect(() => {
    if (!prototype) return;
    const frame = frameRef.current;
    const mobile = window.matchMedia?.('(hover: none) and (pointer: coarse) and (max-width: 1024px)');
    const viewport = window.visualViewport;
    if (!frame || !mobile || !window.ResizeObserver) return;

    function measure() {
      const width = frame.getBoundingClientRect().width;
      const height = frame.getBoundingClientRect().height;
      const { layout } = prototype;
      const valid = ready && !disabled.current && mobile.matches &&
        document.visibilityState === 'visible' &&
        (!viewport || Math.abs(viewport.scale - 1) < 0.01) &&
        width >= layout.minWidth && width <= layout.maxWidth &&
        (height === 750 || height === 770);
      setPosition(valid ? { top: width + layout.imageOffset, left: layout.inset, right: layout.inset, height: layout.height } : null);
    }

    function checkFrameFocus() {
      // Focus may transfer to the iframe just after the parent's blur event.
      setTimeout(() => {
        if (document.activeElement === frame) disarm();
      }, 0);
    }

    function onVisibilityChange() {
      if (document.visibilityState !== 'visible') disarm();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    mobile.addEventListener('change', measure);
    window.addEventListener('resize', measure);
    viewport?.addEventListener('resize', measure);
    window.addEventListener('blur', checkFrameFocus);
    window.addEventListener('pagehide', disarm);
    document.addEventListener('visibilitychange', onVisibilityChange);
    measure();

    return () => {
      observer.disconnect();
      mobile.removeEventListener('change', measure);
      window.removeEventListener('resize', measure);
      viewport?.removeEventListener('resize', measure);
      window.removeEventListener('blur', checkFrameFocus);
      window.removeEventListener('pagehide', disarm);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [prototype, ready, disarm]);

  useEffect(() => () => clearTimeout(loadTimer.current), []);

  return (
    <section className={prototype ? 'presave-campaign presave-campaign--prototype' : 'presave-campaign'} aria-labelledby="presave-title">
      <h1 id="presave-title" className="presave-visually-hidden">{name}</h1>
      {position && (
        <a className="presave-spotify-replacement" href={prototype.authorizationUrl}
          target="_blank" rel="noopener noreferrer" aria-label="Pre-save on Spotify (opens in a new tab)"
          style={position} onClick={() => setTimeout(disarm, 0)}>
          <FaSpotify aria-hidden="true" focusable="false" />
          <span>Pre-save on Spotify</span>
        </a>
      )}
      <iframe ref={frameRef} title={`Pre-save ${name} on PUSH.fm`} src={campaign}
        allow="encrypted-media" loading="eager" onLoad={handleLoad} onFocus={prototype ? disarm : undefined} />
    </section>
  );
}

