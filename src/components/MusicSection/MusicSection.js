import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { formatReleaseDate, getReleaseActions, getReleaseTime, safeUrl, visibleReleases } from '../../utils/releases';
import '../ReleaseActions/styles.css';
import './styles.css';

const MusicSection = ({ releases, now }) => {
  const catalog = visibleReleases(releases).sort((a, b) =>
    (getReleaseTime(b.release_date) ?? -Infinity) - (getReleaseTime(a.release_date) ?? -Infinity)
  );
  return (
    <div className="music-section-new">
      <h1 className="music-section-title">DISCOGRAPHY</h1>
      <div className="releases-grid">
        {catalog.map(release => {
          const { upcoming, links } = getReleaseActions(release, now);
          const artwork = safeUrl(release.cover_art_url);
          const content = (
            <div className="album-cover-container">
              {artwork ? <img src={artwork} alt={release.name || 'Release'} className="album-cover-image" />
                : <div className="release-art-placeholder">{release.name || 'Release'}</div>}
              {upcoming && <span className="release-upcoming-label">Coming {formatReleaseDate(release)}</span>}
            </div>
          );
          const url = links[0]?.url;
          return <motion.div key={release.id} className="release-item" whileHover={{ scale: 1.05 }} transition={{ duration: .3 }}>
            {url ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={release.name + ' ? ' + links[0].label}>{content}</a>
              : <Link to="/discography" aria-label={release.name + ' ? release details'}>{content}</Link>}
          </motion.div>;
        })}
      </div>
    </div>
  );
};

export default MusicSection;
