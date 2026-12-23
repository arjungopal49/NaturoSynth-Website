import React from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getDocs } from 'firebase/firestore/lite';
import HeroSection from './HeroSection/HeroSection';
import MusicSection from './MusicSection/MusicSection';
import useReleases from '../utils/useReleases';
import { Timestamp } from 'firebase/firestore/lite';

jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore/lite', () => ({
  ...jest.requireActual('firebase/firestore/lite'),
  collection: jest.fn(),
  getDocs: jest.fn()
}));

const releaseTime = Date.parse('2027-01-08T05:00:00Z');
const upcoming = {
  name: 'Chance With You', featured: true, type: 'single', release_date: Timestamp.fromMillis(releaseTime),
  release_timezone: 'America/New_York', presave_link: 'https://push.fm/ps/pxvocghb',
  embed_presave: true, spotify_url: 'https://open.spotify.com/track/mock',
  apple_music_url: 'https://music.apple.com/us/album/mock/123'
};
const legacyTitles = ['Dance Destiny', 'Does This Last?', 'Fear of Regret', 'Headphones On', 'In Control', 'Phantom of the Future', 'Reality to Another', 'Silver Chain', 'The Image', 'Through the Motions', 'Timeless Night'];
const legacy = legacyTitles.map((name, i) => ({
  id: 'legacy-' + i, name, type: i % 2 === 0 ? 'single' : 'EP', release_date: '2024-08-23',
  cover_art_url: 'https://example.com/art.png', stream_link: 'https://example.com/listen/' + i
}));

function Catalog() {
  const { releases, now } = useReleases();
  return <MemoryRouter><HeroSection releases={releases} now={now} /><MusicSection releases={releases} now={now} /></MemoryRouter>;
}

test('shows all legacy releases and transitions the open homepage at the release boundary', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(releaseTime - 500);
  getDocs.mockResolvedValue({ docs: [...legacy, { ...upcoming, id: 'chance' }].map(({ id, ...data }) => ({ id, data: () => data })) });
  try {
    await act(async () => render(<Catalog />));
    expect(screen.getByText('Coming January 8, 2027', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pre-Save Now (opens in a new tab)' })).toHaveAttribute('href', upcoming.presave_link);
    legacyTitles.forEach(title => expect(screen.getByRole('img', { name: title })).toBeInTheDocument());
    expect(screen.queryByTitle('Pre-save Chance With You on PUSH.fm')).not.toBeInTheDocument();
    const details = screen.getByText('Pre-save here').closest('details');
    details.open = true;
    fireEvent(details, new Event('toggle'));
    expect(screen.getByTitle('Pre-save Chance With You on PUSH.fm')).toHaveAttribute('src', upcoming.presave_link);
    expect(screen.getByRole('link', { name: 'Open campaign in a new tab' })).toBeVisible();
    act(() => jest.advanceTimersByTime(500));
    expect(screen.getByRole('link', { name: 'Listen on Spotify (opens in a new tab)' })).toHaveAttribute('href', upcoming.spotify_url);
    expect(screen.getByRole('link', { name: 'Listen on Apple Music (opens in a new tab)' })).toHaveAttribute('href', upcoming.apple_music_url);
    expect(screen.queryByTitle('Pre-save Chance With You on PUSH.fm')).not.toBeInTheDocument();
    expect(screen.queryByText('Coming January 8, 2027')).not.toBeInTheDocument();
  } finally { jest.useRealTimers(); }
});
