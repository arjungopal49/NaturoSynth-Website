import React, { useEffect, useRef } from 'react';

export default function NotificationSignup({ upcoming, sectionRef }) {
  const frameRef = useRef(null);

  useEffect(() => {
    if (frameRef.current) window.NaturoSynthSignup?.mount(frameRef.current);
  }, []);

  return (
    <section ref={sectionRef} id="presave-notifications" className="presave-notifications" aria-label="Release notifications" tabIndex={-1}>
      <h2 className="presave-notification-label">{upcoming ? 'Optional signup' : 'Hear about the next drop'}</h2>
      <div className="presave-form">
        {!upcoming && <p className="presave-signup-context">Signup covers the song drop described in the form.</p>}
        <iframe ref={frameRef} title="NaturoSynth Song Drop Waitlist" loading="eager" width="100%" height="550" />
        <a className="presave-text-link" href={window.NaturoSynthSignup?.formUrl || '/drop/'}>Open signup form directly</a>
      </div>
    </section>
  );
}
