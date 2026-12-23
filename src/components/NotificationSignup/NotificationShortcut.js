/*!
 * Bell and chevron-down SVGs from Lucide (https://lucide.dev).
 * Copyright (c) 2026 Lucide Icons and Contributors
 * Permission to use, copy, modify, and/or distribute this software for any purpose
 * with or without fee is hereby granted, provided that the above copyright notice
 * and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
 * FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
 * OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
 * TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE
 * OF THIS SOFTWARE.
 *
 * Chevron-down is derived from Feather, copyright (c) 2013-present Cole Bemis.
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
import React, { useEffect, useState } from 'react';

export default function NotificationShortcut({ sectionRef, scrollRootRef }) {
  const [ready, setReady] = useState(false);
  const [sectionBelow, setSectionBelow] = useState(false);

  useEffect(() => {
    if (!window.matchMedia || !window.IntersectionObserver) return;
    const media = window.matchMedia('(max-width: 799px)');
    let observer;
    let timer;

    function monitor() {
      observer?.disconnect();
      window.clearTimeout(timer);
      setReady(false);
      setSectionBelow(false);
      if (!media.matches || !sectionRef.current || !scrollRootRef.current) return;

      // Hide once roughly 80px of the notification section is visible.
      // Also stay hidden when the visitor has scrolled past it.
      observer = new IntersectionObserver(([entry]) => {
        setSectionBelow(!entry.isIntersecting && entry.rootBounds &&
          entry.boundingClientRect.top >= entry.rootBounds.bottom);
      }, {
        root: scrollRootRef.current,
        rootMargin: '0px 0px -80px 0px'
      });
      observer.observe(sectionRef.current);
      timer = window.setTimeout(() => setReady(true), 2000);
    }

    monitor();
    if (media.addEventListener) media.addEventListener('change', monitor);
    else media.addListener(monitor);
    return () => {
      if (media.removeEventListener) media.removeEventListener('change', monitor);
      else media.removeListener(monitor);
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, [sectionRef, scrollRootRef]);

  function scrollToNotifications() {
    const section = sectionRef.current;
    if (!section) return;
    section.focus({ preventScroll: true });
    section.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  }

  if (!ready || !sectionBelow) return null;

  return (
    <div className="presave-shortcut-dock">
      <button type="button" className="presave-shortcut" onClick={scrollToNotifications}
        aria-controls="presave-notifications">
        {/* Bell and chevron-down icons from Lucide (ISC license). */}
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.268 21a2 2 0 0 0 3.464 0" />
          <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8a6 6 0 0 0-12 0c0 4.499-1.411 5.956-2.738 7.326" />
        </svg>
        <span>Get notified when it drops</span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
