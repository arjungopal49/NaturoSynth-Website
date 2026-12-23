import { getReleaseActions, selectFeaturedRelease, getReleaseTime, formatReleaseDate, visibleReleases, isPushCampaign, findReleaseBySlug, releaseSlug } from './releases';
import { Timestamp } from 'firebase/firestore/lite';

const time = Date.parse('2027-01-08T05:00:00Z');
const release = {
  id: 'chance',
  name: 'Chance With You',
  release_date: Timestamp.fromMillis(time),
  release_timezone: 'America/New_York',
  presave_link: 'https://push.fm/ps/pxvocghb',
  spotify_url: 'https://open.spotify.com/track/test',
  apple_music_url: 'https://music.apple.com/us/album/test/123',
  embed_presave: true,
  featured: true
};

test('pre-save and embed before boundary, direct streaming exactly at and after boundary', () => {
  expect(getReleaseActions(release, time - 1)).toMatchObject({ upcoming: true, embed: release.presave_link, links: [{ label: 'Pre-Save Now', url: release.presave_link }] });
  for (const now of [time, time + 1]) {
    expect(getReleaseActions(release, now)).toMatchObject({ upcoming: false, embed: '', links: [
      { label: 'Listen on Spotify', url: release.spotify_url }, { label: 'Listen on Apple Music', url: release.apple_music_url }
    ] });
  }
  expect(formatReleaseDate(release)).toBe('January 8, 2027');
});

test('fallback, missing and delayed availability', () => {
  const base = { ...release, spotify_url: '', apple_music_url: '' };
  expect(getReleaseActions({ ...base, presave_auto_convert: true }, time).links[0].label).toBe('Listen Now');
  expect(getReleaseActions(base, time).links[0].label).toBe('Check Release Availability');
  expect(getReleaseActions({ ...release, streaming_available: false }, time).message).toBe('Streaming links coming soon.');
  expect(getReleaseActions({ release_date: release.release_date }, time).links).toEqual([]);
  expect(getReleaseActions({ release_date: release.release_date }, time - 1).message).toBe('Pre-save details coming soon.');
});

test('legacy documents, timestamp formats, visibility and feature selection', () => {
  const legacy = { name: 'Legacy', release_date: '2026-02-06', stream_link: 'https://example.com/listen' };
  const later = { ...release, id: 'later', release_date: '2027-03-01T05:00:00Z' };
  expect(getReleaseActions(legacy, time).links).toEqual([{ label: 'Listen Now', url: legacy.stream_link }]);
  expect(formatReleaseDate(legacy)).toBe('February 6, 2026');
  expect(getReleaseTime(new Date(time))).toBe(time);
  expect(getReleaseTime('2027-01-08T05:00:00')).toBe(time);
  expect(getReleaseTime('invalid')).toBeNull();
  expect(selectFeaturedRelease([legacy, later, release], time - 1)).toBe(release);
  expect(selectFeaturedRelease([legacy, later, release], time)).toBe(later);
  expect(selectFeaturedRelease([legacy, { ...release, featured: false }], time)).toBe(legacy);
  expect(visibleReleases([legacy, { ...release, discography_visible: false }])).toEqual([legacy]);
});

test('rejects unsafe and session-specific embed URLs while preserving legacy links', () => {
  expect(isPushCampaign(release.presave_link)).toBe(true);
  expect(isPushCampaign(release.presave_link + '?state=temporary')).toBe(false);
  expect(isPushCampaign('https://push.fm:8443/ps/pxvocghb')).toBe(false);
  expect(getReleaseActions({ stream_link: 'javascript:alert(1)' }, time).links).toEqual([]);
  expect(getReleaseActions({ stream_links: { Spotify: release.spotify_url, Other: 'https://example.com' } }, time).links).toHaveLength(2);
});

test('platform-specific actions require the expected HTTPS store and release path', () => {
  const wrongStores = { ...release, spotify_url: 'https://example.com/track/test', apple_music_url: 'https://music.apple.com/us/artist/mock/123' };
  expect(getReleaseActions(wrongStores, time).links).toEqual([{ label: 'Check Release Availability', url: release.presave_link }]);
  expect(getReleaseActions({ ...release, spotify_url: 'http://open.spotify.com/track/test' }, time).links).toEqual([{ label: 'Listen on Apple Music', url: release.apple_music_url }]);
});

test('duplicate readable slugs fail closed while stable ID aliases always resolve', () => {
  const a = { id: 'a', slug: 'same' };
  const b = { id: 'b', slug: 'same' };
  expect(findReleaseBySlug([a, b], 'same')).toBeNull();
  expect(findReleaseBySlug([a, b], '~a')).toBe(a);
  expect(releaseSlug({ id: 'Legacy-ID' })).toBe('~Legacy-ID');
  expect(findReleaseBySlug([a], 'same')).toBe(a);
});
