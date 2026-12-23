export const DEFAULT_RELEASE_ZONE = 'America/Chicago';

export function getReleaseTime(value) {
  if (value == null || value === '') return null;
  // Interpret legacy zone-less ISO date/time strings consistently across visitors.
  const input = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value) ? value + 'Z' : value;
  const date = typeof value.toMillis === 'function' ? value.toMillis()
    : typeof value.toDate === 'function' ? value.toDate().getTime()
    : new Date(input).getTime();
  return Number.isFinite(date) ? date : null;
}

export function formatReleaseDate(release) {
  const time = getReleaseTime(release.release_date);
  if (time === null) return 'Date TBD';
  const dateOnly = typeof release.release_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(release.release_date);
  const options = { month: 'long', day: 'numeric', year: 'numeric', timeZone: dateOnly ? 'UTC' : release.release_timezone || DEFAULT_RELEASE_ZONE };
  try {
    return new Intl.DateTimeFormat('en-US', options).format(time);
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: DEFAULT_RELEASE_ZONE }).format(time);
  }
}

export function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim());
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function isPushCampaign(value) {
  const url = safeUrl(value);
  if (!url) return false;
  const parsed = new URL(url);
  return parsed.origin === 'https://push.fm' && /^\/ps\/[^/]+\/?$/.test(parsed.pathname) && !parsed.search && !parsed.hash;
}

function platformStreamingUrl(value, platform) {
  const url = safeUrl(value);
  if (!url) return '';
  const parsed = new URL(url);
  return parsed.origin === `https://${platform.host}` && platform.path.test(parsed.pathname) ? url : '';
}

export function normalizeLinks(value) {
  if (typeof value === 'string') value = [{ label: 'Listen Now', url: value }];
  if (value && !Array.isArray(value)) value = Object.entries(value).map(([label, url]) => ({ label, url }));
  return (value || []).map((entry, index) => {
    if (typeof entry === 'string') entry = { url: entry };
    if (!entry || typeof entry !== 'object') return null;
    const url = safeUrl(entry.url || entry.href || entry.link || entry.video_url || entry.youtubeUrl);
    const label = entry.label || entry.title || entry.name || `Link ${index + 1}`;
    return url ? { label, url } : null;
  }).filter(Boolean);
}

export function isUpcoming(release, now = Date.now()) {
  const time = getReleaseTime(release.release_date);
  return time !== null && time > now;
}

export function getReleaseActions(release, now = Date.now()) {
  const upcoming = isUpcoming(release, now);
  const general = safeUrl(release.stream_link);
  const campaign = safeUrl(release.presave_link) || (isPushCampaign(general) ? general : '');
  if (upcoming) {
    const url = campaign || (release.presave_link == null ? general : '');
    return { upcoming, links: url ? [{ label: 'Pre-Save Now', url }] : [], embed: release.embed_presave === true && isPushCampaign(campaign) ? campaign : '', message: url ? '' : 'Pre-save details coming soon.' };
  }
  if (getReleaseTime(release.release_date) === null && campaign) {
    return { upcoming: false, links: [{ label: 'Release Details', url: campaign }], embed: '', message: 'Release date to be announced.' };
  }
  const legacyLinks = normalizeLinks(release.stream_links || release.streaming_links || release.streaming || release.platform_links);
  const configured = [
    { field: 'spotify_url', label: 'Listen on Spotify', host: 'open.spotify.com', path: /^\/(?:intl-[^/]+\/)?(?:album|track)\/[^/]+/ },
    { field: 'apple_music_url', label: 'Listen on Apple Music', host: 'music.apple.com', path: /^\/(?:[a-z]{2}\/)?(?:album|song)\// }
  ];
  const links = release.streaming_available === false ? [] : [
    ...configured.map(platform => ({ label: platform.label, url: platformStreamingUrl(release[platform.field], platform) })).filter(link => link.url),
    ...legacyLinks.filter(link => !configured.some(platform => release[platform.field] !== undefined &&
      (new URL(link.url).hostname === platform.host || link.label.toLowerCase().includes(platform.field === 'spotify_url' ? 'spotify' : 'apple'))))
  ];
  if (release.streaming_available !== false && general && general !== campaign && !links.some(link => link.url === general)) {
    links.push({ label: 'Listen Now', url: general });
  }
  if (campaign && !links.some(link => link.url === campaign) && (links.length === 0 || (release.presave_auto_convert === true && links.length < 2))) {
    links.push({ label: release.streaming_available !== false && release.presave_auto_convert === true ? 'Listen Now' : 'Check Release Availability', url: campaign });
  }
  const available = links.some(link => link.label !== 'Check Release Availability');
  return { upcoming, links, embed: '', message: available ? '' : 'Streaming links coming soon.' };
}

export function selectFeaturedRelease(releases, now = Date.now()) {
  const eligible = releases.filter(release => release.featured !== false);
  const explicit = eligible.filter(release => release.featured === true);
  const pool = explicit.length ? explicit : eligible;
  const upcoming = pool.filter(release => isUpcoming(release, now));
  if (upcoming.length) return [...upcoming].sort((a, b) => getReleaseTime(a.release_date) - getReleaseTime(b.release_date))[0];
  return [...pool].sort((a, b) => (getReleaseTime(b.release_date) ?? -Infinity) - (getReleaseTime(a.release_date) ?? -Infinity))[0] || null;
}

export function visibleReleases(releases) {
  return releases.filter(release => release.discography_visible !== false);
}

// Stored slugs survive title changes. The reserved tilde prefix makes legacy
// document-ID URLs distinct from every editable, lowercase release slug.
export function releaseSlug(release) {
  return typeof release.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(release.slug)
    ? release.slug : `~${release.id}`;
}

export function findReleaseBySlug(releases, slug) {
  if (typeof slug !== 'string' || !slug) return null;
  if (slug.startsWith('~')) return releases.find(release => `~${release.id}` === slug) || null;
  const matches = releases.filter(release => releaseSlug(release) === slug);
  return matches.length === 1 ? matches[0] : null;
}

export function selectPromotedRelease(releases, now = Date.now()) {
  const eligible = releases.filter(release => release.featured !== false);
  const upcoming = eligible.filter(release => isUpcoming(release, now));
  if (upcoming.length) return selectFeaturedRelease(upcoming, now);

  const released = eligible.filter(release => {
    const time = getReleaseTime(release.release_date);
    return time !== null && time <= now;
  }).sort((a, b) => getReleaseTime(b.release_date) - getReleaseTime(a.release_date));
  return released.find(release => getReleaseActions(release, now).links.some(link =>
    link.label !== 'Check Release Availability')) || released[0] || null;
}
