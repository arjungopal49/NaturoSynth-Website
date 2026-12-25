import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaSpotify } from 'react-icons/fa';

const settleDelay = 2500;

export default function PresaveCampaign({ campaign, name, prototype, debug = false }) {
  const frameRef = useRef(null);
  const readyAt = useRef(null);
  const disabled = useRef(false);
  const loadTimer = useRef(null);
  const measureRef = useRef(null);
  const lastStatus = useRef('');
  const [position, setPosition] = useState(null);
  const [initialPending, setInitialPending] = useState(Boolean(prototype));
  const [trace, setTrace] = useState([]);

  const record = useCallback((message) => {
    if (debug) setTrace(previous => [...previous.slice(-11), message]);
  }, [debug]);

  const disarm = useCallback((reason) => {
    if (disabled.current) return;
    disabled.current = true;
    clearTimeout(loadTimer.current);
    setPosition(null);
    setInitialPending(false);
    record(reason);
  }, [record]);

  function handleLoad() {
    if (!prototype || disabled.current) return;
    if (readyAt.current !== null) {
      disarm('Off: campaign iframe loaded again');
      return;
    }
    // The provider loads its content after the iframe's load event.
    readyAt.current = Date.now() + settleDelay;
    record('Campaign iframe loaded');
    loadTimer.current = setTimeout(() => measureRef.current?.(), settleDelay);
  }

  function focusSpotify(event) {
    // iOS does not always focus a tapped link. Give this native gesture its
    // own focus before opening the tab so blur cannot inherit iframe focus.
    event.currentTarget.focus({ preventScroll: true });
    record('Native Spotify link activated');
  }

  useEffect(() => {
    if (!prototype) return;
    const frame = frameRef.current;
    const mobile = window.matchMedia?.('(hover: none) and (pointer: coarse) and (max-width: 1024px)');
    const viewport = window.visualViewport;
    if (!frame || !mobile || !window.ResizeObserver) {
      setInitialPending(false);
      return;
    }

    function measure() {
      if (disabled.current) return;
      const { width, height } = frame.getBoundingClientRect();
      const { layout } = prototype;
      const calibratedHeight = Math.abs(height - 750) <= 0.5 || Math.abs(height - 770) <= 0.5;
      let status = 'On: replacement visible';
      if (!mobile.matches) status = 'Off: viewport does not match the mobile layout';
      else if (document.visibilityState !== 'visible') status = 'Paused: page is in the background';
      else if (viewport && Math.abs(viewport.scale - 1) >= 0.01) status = 'Paused: page is zoomed';
      else if (width < layout.minWidth - 0.5 || width > layout.maxWidth + 0.5 || !calibratedHeight) {
        status = `Off: iframe size ${Math.round(width)} × ${Math.round(height)} is outside calibration`;
      } else if (readyAt.current === null) status = 'Waiting: campaign iframe has not loaded';
      else if (Date.now() < readyAt.current) status = 'Waiting: campaign layout settling';

      if (lastStatus.current !== status) {
        lastStatus.current = status;
        record(status);
      }
      if (readyAt.current !== null && Date.now() >= readyAt.current) setInitialPending(false);
      setPosition(status === 'On: replacement visible'
        ? { top: width + layout.imageOffset, left: layout.inset, right: layout.inset, height: layout.height }
        : null);
    }

    let frameFocusTimer;
    let resumeFrame;
    function checkFrameFocus() {
      // Focus may transfer just after the parent loses focus.
      clearTimeout(frameFocusTimer);
      frameFocusTimer = setTimeout(() => {
        if (document.activeElement === frame) disarm('Off: campaign iframe received focus');
      }, 0);
    }

    function resume(event) {
      record(event.type === 'visibilitychange' ? `Page ${document.visibilityState}` : event.type);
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
  }, [prototype, disarm, record]);

  useEffect(() => () => clearTimeout(loadTimer.current), []);

  const campaignClass = ['presave-campaign', prototype && 'presave-campaign--prototype',
    initialPending && 'presave-campaign--initial-pending'].filter(Boolean).join(' ');

  return (
    <>
      {debug && (
        <details className="presave-spotify-debug">
          <summary>Spotify test diagnostics</summary>
          <ol>{trace.map((entry, index) => <li key={index}>{entry}</li>)}</ol>
        </details>
      )}
      <section className={campaignClass} aria-labelledby="presave-title">
        <h1 id="presave-title" className="presave-visually-hidden">{name}</h1>
        {position && (
          <a className="presave-spotify-replacement" href={prototype.authorizationUrl}
            target="_blank" rel="noopener noreferrer" aria-label="Pre-save on Spotify (opens in a new tab)"
            style={position} onClick={focusSpotify}>
            <FaSpotify aria-hidden="true" focusable="false" />
            <span>Pre-save on Spotify</span>
          </a>
        )}
        <iframe ref={frameRef} title={`Pre-save ${name} on PUSH.fm`} src={campaign}
          allow="encrypted-media" loading="eager" onLoad={handleLoad}
          onFocus={prototype ? () => disarm('Off: campaign iframe received focus') : undefined} />
      </section>
    </>
  );
}
