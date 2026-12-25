import React, { useEffect, useRef } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import useReleases from '../utils/useReleases';
import { findReleaseBySlug, formatReleaseDate, getReleaseTime, getReleaseActions, isUpcoming, safeUrl, selectPromotedRelease } from '../utils/releases';
import ReleaseActions from '../components/ReleaseActions/ReleaseActions';
import PresaveCampaign from '../components/ReleaseActions/PresaveCampaign';
import { getSpotifyPresavePrototype } from '../utils/spotifyPresavePrototype';
import NotificationSignup from '../components/NotificationSignup/NotificationSignup';
import NotificationShortcut from '../components/NotificationSignup/NotificationShortcut';
import logo from '../data/Pictures/Icons/NSLogoWhite.png';
import './presave.css';

export default function Presave() {
  const { slug } = useParams();
  const { search } = useLocation();
  const { releases, isLoading, error, now } = useReleases();
  const release = slug ? findReleaseBySlug(releases, slug) : selectPromotedRelease(releases, now);
  const upcoming = release && isUpcoming(release, now);
  const date = release && getReleaseTime(release.release_date);
  const name = release?.name || 'Upcoming music';
  // Promotional pages display any supported upcoming campaign immediately.
  // The existing admin embed preference still controls homepage/discography.
  const campaign = release && getReleaseActions({ ...release, embed_presave: true }, now).embed;
  const spotifyPrototype = getSpotifyPresavePrototype(release, campaign, search);
  const notificationRef = useRef(null);
  const scrollRootRef = useRef(null);
  const notificationAvailable = !isLoading && (!slug || release);
  const shortcutEnabled = Boolean(campaign && notificationAvailable);
  const artwork = safeUrl(release?.cover_art_url);
  const backdrop = campaign && artwork ? { '--presave-artwork': `url(${JSON.stringify(artwork)})` } : undefined;

  useEffect(() => {
    const previous = document.title;
    document.title = release ? `${name} | NaturoSynth` : 'Music | NaturoSynth';
    return () => { document.title = previous; };
  }, [release, name]);

  return (
    <div className={shortcutEnabled ? "presave-shell presave-shell--shortcut" : "presave-shell"}>
      {shortcutEnabled && <NotificationShortcut sectionRef={notificationRef} scrollRootRef={scrollRootRef} />}
      <div className="presave-scrollport" ref={scrollRootRef}>
        <main className={campaign ? "presave-page presave-page--campaign" : "presave-page"} style={backdrop}>
          <header className="presave-header">
            <Link to="/" aria-label="NaturoSynth homepage"><img src={logo} alt="NaturoSynth" /></Link>
            {campaign && <a className="presave-campaign-fallback" href={campaign}>Open on PUSH.fm</a>}
          </header>
          <div className="presave-content">
            {isLoading ? <p className="presave-status" role="status">Loading release…</p> : error && !release ?
              <section className="presave-empty"><h1>Release unavailable</h1><p>We couldn't load the music right now.</p><button type="button" className="presave-button" onClick={() => window.location.reload()}>Try again</button></section> :
              slug && !release ?
                <section className="presave-empty"><h1>Release not found</h1><p>This release link is unavailable.</p><Link to="/presave" className="presave-button">See latest release</Link></section> :
                campaign ? (
                  <PresaveCampaign key={campaign} campaign={campaign} name={name} prototype={spotifyPrototype}
                    debug={Boolean(spotifyPrototype && new URLSearchParams(search).get('spotify-overlay-debug') === '1')} />
                ) : release ? (
                  <section className="presave-release" aria-labelledby="presave-title">
                    <div className="presave-artwork">
                      {artwork ? <img src={artwork} alt={`${name} cover artwork`} /> :
                        <div className="release-art-placeholder">{name}</div>}
                    </div>
                    <div className="presave-release-info">
                      <p className="presave-release-type">{release.artist || 'NaturoSynth'} · {release.type || 'Single'}</p>
                      <h1 id="presave-title">{name}</h1>
                      <p className="presave-release-date">{upcoming ? 'Coming ' : date !== null ? 'Released ' : ''}{formatReleaseDate(release)}</p>
                      <ReleaseActions key={release.id} release={release} now={now} landing linkClassName="presave-button" />
                    </div>
                  </section>
                ) : (
                  <section className="presave-empty"><h1>New music is on the way</h1><p>Check back for our next release.</p><Link to="/discography" className="presave-button">Explore the discography</Link></section>
                )
            }
            {notificationAvailable && <NotificationSignup upcoming={Boolean(upcoming)} sectionRef={notificationRef} />}
          </div>
          <footer className="presave-footer"><Link to="/">Back to naturosynth.com</Link></footer>
        </main>
      </div>
    </div>
  );
}
