import React from 'react';
import { motion } from 'framer-motion';
import { FaSpotify, FaApple } from 'react-icons/fa';
import { getReleaseActions } from '../../utils/releases';
import './styles.css';

export default function ReleaseActions({ release, now, linkClassName, hero = false, landing = false }) {
  const { links, embed, message, upcoming } = getReleaseActions(release, now);
  const [embedOpen, setEmbedOpen] = React.useState(false);
  return (
    <div className="release-actions">
      {links.length > 0 && <div className="release-action-links">
        {links.map(({ label, url }) => {
          const actionLabel = landing && upcoming ? 'Pre-save / Pre-add' : label;
          return <motion.a key={`${label}-${url}`} href={url} className={linkClassName}
            target={landing ? undefined : "_blank"} rel="noopener noreferrer"
            aria-label={landing ? actionLabel : `${label} (opens in a new tab)`}
            whileHover={hero ? { scale: 1.05 } : undefined} whileTap={hero ? { scale: 0.95 } : undefined}>
            {actionLabel}
          </motion.a>;
        })}
      </div>}
      {upcoming && links.length > 0 && (
        <p className="release-platforms"><FaSpotify aria-hidden="true" /> {landing ? "Spotify pre-save" : "Spotify"} <FaApple aria-hidden="true" /> {landing ? "Apple Music pre-add" : "Apple Music"}</p>
      )}
      {message && <p className="release-action-message" role="status">{message}</p>}
      {embed && <details className="release-embed" onToggle={event => setEmbedOpen(event.currentTarget.open)}>
        <summary>{landing ? "Choose a platform here" : "Pre-save here"}</summary>
        <div className="release-embed-content">
          {embedOpen && <iframe title={`Pre-save ${release.name || 'upcoming release'} on PUSH.fm`} src={embed} allow="encrypted-media" loading="lazy" />}
          <a href={embed} target="_blank" rel="noopener noreferrer">Open campaign in a new tab</a>
        </div>
      </details>}
    </div>
  );
}
