import React, { useEffect, useState, useRef } from 'react';
import { selectFeaturedRelease, formatReleaseDate, isUpcoming, safeUrl } from '../../utils/releases';
import ReleaseActions from '../ReleaseActions/ReleaseActions';
import { optimizeCloudinaryVideoUrl } from '../../cloudinary';
import './styles.css';

// Import band photo as background
const bandPhoto = require('../../data/Pictures/Performances/2026_01_24_BeatKitchen/BK1.jpg');

const HeroSection = ({ releases, now }) => {
  const release = selectFeaturedRelease(releases, now);
  const isFutureRelease = release && isUpcoming(release, now);
  const violinClip = optimizeCloudinaryVideoUrl(release?.violin_clip);
  const droneClip = optimizeCloudinaryVideoUrl(release?.drone_clip);
  const [isHovering, setIsHovering] = useState(false);
  const [activeClip, setActiveClip] = useState('violin'); // 'violin' or 'drone'
  const violinVideoRef = useRef(null);
  const droneVideoRef = useRef(null);

  useEffect(() => {
    setIsHovering(false);
    setActiveClip('violin');
  }, [release?.id]);

  const handleMouseEnter = () => {
    if (!violinClip || !droneClip) return;
    
    setIsHovering(true);
    
    // Resume the currently active clip from where it left off
    // Videos will start playing once they're buffered (preload="auto" handles this)
    if (activeClip === 'violin' && violinVideoRef.current) {
      violinVideoRef.current.play().catch(err => {
        console.error('Error playing violin clip:', err);
      });
    } else if (activeClip === 'drone' && droneVideoRef.current) {
      droneVideoRef.current.play().catch(err => {
        console.error('Error playing drone clip:', err);
      });
    }
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    
    // Just pause, don't reset - keep position for resume
    if (violinVideoRef.current) {
      violinVideoRef.current.pause();
    }
    if (droneVideoRef.current) {
      droneVideoRef.current.pause();
    }
  };

  const handleViolinEnded = () => {
    if (!isHovering) return;
    
    // Switch to drone clip and start from beginning
    setActiveClip('drone');
    if (droneVideoRef.current) {
      droneVideoRef.current.currentTime = 0;
      droneVideoRef.current.play().catch(err => {
        console.error('Error playing drone clip:', err);
      });
    }
  };

  const handleDroneEnded = () => {
    if (!isHovering) return;
    
    // Switch back to violin clip and start from beginning
    setActiveClip('violin');
    if (violinVideoRef.current) {
      violinVideoRef.current.currentTime = 0;
      violinVideoRef.current.play().catch(err => {
        console.error('Error playing violin clip:', err);
      });
    }
  };

  return (
    <div className="hero-section-new" style={{
      backgroundImage: `url(${bandPhoto})`
    }}>
      <div className="hero-overlay-new"></div>
      
      {/* Background Video Layer */}
      {violinClip && droneClip && (
        <div className={`hero-video-background ${isHovering ? 'visible' : ''}`}>
          <div className="hero-video-overlay"></div>
          <video
            ref={violinVideoRef}
            className={`hero-background-video ${activeClip === 'violin' && isHovering ? 'active' : ''}`}
            src={violinClip}
            muted
            playsInline
            preload="auto"
            onEnded={handleViolinEnded}
          >
            <source src={violinClip} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
          <video
            ref={droneVideoRef}
            className={`hero-background-video ${activeClip === 'drone' && isHovering ? 'active' : ''}`}
            src={droneClip}
            muted
            playsInline
            preload="auto"
            onEnded={handleDroneEnded}
          >
            <source src={droneClip} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      )}
      
      <div className={`hero-content-centered ${isHovering ? 'blurred' : ''}`}>
        {/* Album Cover + Release Info + CTA */}
        {release && (
          <div className="hero-release-section">
            <div 
              className="hero-album-container-centered"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              {safeUrl(release.cover_art_url) ? (
                <img 
                  src={safeUrl(release.cover_art_url)}
                  alt={`${release.name} cover art`}
                  className="hero-album-cover-centered"
                />
              ) : <div className="release-art-placeholder">{release.name}</div>}
            </div>

            <div className="hero-release-info-centered">
              <h3 className="hero-release-name-centered">{release.name}</h3>
              {isFutureRelease && <p className="hero-release-date-centered">Coming {formatReleaseDate(release)}</p>}
            </div>

            <ReleaseActions key={release.id} release={release} now={now} hero linkClassName="hero-stream-button-centered" />
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroSection;
