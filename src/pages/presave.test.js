import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getDocs, Timestamp } from 'firebase/firestore/lite';
import Presave from './presave';

jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore/lite', () => ({
  ...jest.requireActual('firebase/firestore/lite'),
  collection: jest.fn(),
  getDocs: jest.fn()
}));

const releaseTime = Date.parse('2027-01-08T05:00:00Z');
const campaign = 'https://push.fm/ps/pxvocghb';
const chance = {
  id: 'chance-id', slug: 'chance-with-you', name: 'Chance With You', type: 'single',
  release_date: Timestamp.fromMillis(releaseTime), release_timezone: 'America/New_York',
  cover_art_url: 'https://example.com/cover.png', presave_link: campaign,
  spotify_url: 'https://open.spotify.com/track/mock', apple_music_url: 'https://music.apple.com/us/album/mock/123',
  featured: true, embed_presave: true
};
const old = {
  id: 'old-id', name: 'Older EP', featured: true,
  release_date: '2024-08-23', stream_link: 'https://example.com/listen'
};
const next = { ...chance, id: 'next', slug: 'next-song', name: 'Next song', featured: null, release_date: Timestamp.fromMillis(releaseTime + 86400000) };
const embedUrl = 'https://tally.so/embed/7XlZ72?alignLeft=0&hideTitle=1&transparentBackground=1&dynamicHeight=1';

function mockRecords(records) {
  getDocs.mockResolvedValue({ docs: records.map(({ id, ...data }) => ({ id, data: () => data })) });
}

async function openRoute(url, records) {
  mockRecords(records);
  await act(async () => render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/presave" element={<Presave />} /><Route path="/presave/:slug" element={<Presave />} /></Routes>
    </MemoryRouter>
  ));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(releaseTime - 1000);
  window.NaturoSynthSignup = {
    formUrl: 'https://tally.so/r/7XlZ72',
    mount: jest.fn(frame => frame.setAttribute('data-tally-src', embedUrl))
  };
});

afterEach(() => {
  delete window.NaturoSynthSignup;
  jest.useRealTimers();
});

test('generic URL promotes the featured upcoming release despite a previously featured release', async () => {
  await openRoute('/presave', [old, { ...chance, featured: null, embed_presave: false }]);
  expect(screen.getByRole('heading', { name: chance.name })).toBeInTheDocument();
  const frame = screen.getByTitle('Pre-save Chance With You on PUSH.fm');
  expect(frame).toHaveAttribute('src', campaign);
  expect(frame).toHaveAttribute('loading', 'eager');
  expect(screen.getByRole('link', { name: 'Open on PUSH.fm' })).toHaveAttribute('href', campaign);
  expect(screen.getByRole('link', { name: 'Open on PUSH.fm' })).not.toHaveAttribute('target');
  expect(screen.queryByRole('link', { name: 'Pre-save / Pre-add' })).not.toBeInTheDocument();
  expect(screen.queryByText('Choose a platform here')).not.toBeInTheDocument();
  expect(screen.queryByRole('img', { name: /Chance With You cover artwork/ })).not.toBeInTheDocument();
  expect(screen.queryByText('Coming January 8, 2027')).not.toBeInTheDocument();
  const signup = screen.getByTitle('NaturoSynth Song Drop Waitlist');
  expect(signup).toHaveAttribute('loading', 'eager');
  expect(signup).toHaveAttribute('data-tally-src', embedUrl);
  expect(window.NaturoSynthSignup.mount).toHaveBeenCalledWith(signup);
  expect(screen.getByText('Optional signup')).toBeInTheDocument();
  expect(signup.closest('details')).toBeNull();
});

test('specific release URL and optional signup survive release-day transition', async () => {
  await openRoute('/presave/chance-with-you', [old, chance, next]);
  const signup = screen.getByTitle('NaturoSynth Song Drop Waitlist');
  expect(signup).toHaveAttribute('data-tally-src', embedUrl);
  expect(window.NaturoSynthSignup.mount).toHaveBeenCalledWith(signup);
  expect(screen.getByRole('link', { name: 'Open signup form directly' })).toHaveAttribute('href', 'https://tally.so/r/7XlZ72');
  expect(screen.getByTitle('Pre-save Chance With You on PUSH.fm')).toHaveAttribute('src', campaign);
  expect(screen.getByRole('link', { name: 'Open on PUSH.fm' })).toHaveAttribute('href', campaign);
  expect(screen.queryByRole('link', { name: 'Pre-save / Pre-add' })).not.toBeInTheDocument();
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByRole('heading', { name: chance.name })).toBeInTheDocument();
  expect(screen.getByText('Released January 8, 2027')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Chance With You cover artwork' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Open on PUSH.fm' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Listen on Spotify' })).toHaveAttribute('href', chance.spotify_url);
  expect(screen.getByRole('link', { name: 'Listen on Apple Music' })).toHaveAttribute('href', chance.apple_music_url);
  expect(screen.getByText('Hear about the next drop')).toBeInTheDocument();
  expect(screen.getByTitle('NaturoSynth Song Drop Waitlist')).toBe(signup);
  expect(screen.queryByTitle('Pre-save Chance With You on PUSH.fm')).not.toBeInTheDocument();
});

test('generic URL switches to the next upcoming release while an open page crosses the release time', async () => {
  await openRoute('/presave', [old, chance, next]);
  expect(screen.getByRole('heading', { name: chance.name })).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByRole('heading', { name: next.name })).toBeInTheDocument();
});

test('no upcoming release uses the latest released record with a streaming destination', async () => {
  await openRoute('/presave', [old, { id: 'no-links', name: 'No links', release_date: '2026-08-01' }]);
  expect(screen.getByRole('heading', { name: old.name })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Listen Now' })).toHaveAttribute('href', old.stream_link);
  expect(screen.getByText('Hear about the next drop')).toBeInTheDocument();
});

test('legacy ID-based release URL remains available', async () => {
  await openRoute('/presave/~old-id', [chance, old]);
  expect(screen.getByRole('heading', { name: old.name })).toBeInTheDocument();
});

test('unknown and duplicate slugs display not found rather than a different release', async () => {
  await openRoute('/presave/missing', [chance]);
  expect(screen.getByRole('heading', { name: 'Release not found' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'See latest release' })).toHaveAttribute('href', '/presave');
});

test('empty collection retains notification signup and a link to the discography', async () => {
  await openRoute('/presave', []);
  expect(screen.getByRole('heading', { name: 'New music is on the way' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Explore the discography' })).toHaveAttribute('href', '/discography');
  expect(screen.getByText('Hear about the next drop')).toBeInTheDocument();
});

test('non-PUSH upcoming campaigns retain native details and a hosted action', async () => {
  const external = { ...chance, presave_link: 'https://example.com/presave' };
  await openRoute('/presave/chance-with-you', [external]);
  expect(screen.getByRole('img', { name: 'Chance With You cover artwork' })).toBeInTheDocument();
  expect(screen.getByText('Coming January 8, 2027')).toBeInTheDocument();
  expect(screen.queryByTitle('Pre-save Chance With You on PUSH.fm')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Pre-save / Pre-add' })).toHaveAttribute('href', external.presave_link);
});

test('future promoted release immediately replaces the campaign at the release boundary', async () => {
  await openRoute('/presave', [chance, { ...next, presave_link: 'https://push.fm/ps/next-song' }]);
  expect(screen.getByTitle('Pre-save Chance With You on PUSH.fm')).toHaveAttribute('src', campaign);
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByTitle('Pre-save Next song on PUSH.fm')).toHaveAttribute('src', 'https://push.fm/ps/next-song');
  expect(screen.queryByTitle('Pre-save Chance With You on PUSH.fm')).not.toBeInTheDocument();
});
