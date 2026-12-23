import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { getDocs, Timestamp } from 'firebase/firestore/lite';
import Discography from './discography';

jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore/lite', () => ({
  ...jest.requireActual('firebase/firestore/lite'),
  collection: jest.fn(),
  getDocs: jest.fn()
}));
jest.mock('../utils/gsapInit', () => ({ initLenis: jest.fn(), destroyLenis: jest.fn() }));
jest.mock('../utils/musicStack', () => ({
  initMusicStack: () => ({ selectSlide: (card, callback) => callback(), deselectSlide: jest.fn(), cleanup: jest.fn() })
}));

test('keeps the selected album detail panel open across release time and respects visibility', async () => {
  jest.useFakeTimers();
  const time = Date.parse('2027-01-08T05:00:00Z');
  jest.setSystemTime(time - 1500);
  const release = {
    name: 'Upcoming Album', type: 'album', release_date: Timestamp.fromMillis(time),
    release_timezone: 'America/New_York', presave_link: 'https://push.fm/ps/mock',
    spotify_url: 'https://open.spotify.com/album/mock',
    tracks: [{ title: 'Track One', lyrics: 'Example' }]
  };
  getDocs.mockResolvedValue({ docs: [
    { id: 'album', data: () => release },
    { id: 'hidden', data: () => ({ ...release, name: 'Hidden', discography_visible: false }) },
    { id: 'old', data: () => ({ name: 'Legacy EP', type: 'EP', release_date: '2024-08-23', stream_link: 'https://example.com/listen' }) }
  ] });
  try {
    await act(async () => render(<Discography />));
    act(() => jest.advanceTimersByTime(300));
    expect(screen.queryByRole('button', { name: /Hidden/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Legacy EP/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Upcoming Album.*Coming January 8, 2027/ }));
    expect(screen.getByText('Album', { selector: '.release-type-badge' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pre-Save Now/ })).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1200));
    expect(screen.getByRole('link', { name: /Listen on Spotify/ })).toHaveAttribute('href', release.spotify_url);
    expect(screen.getByText('Track One')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Pre-Save Now/ })).not.toBeInTheDocument();
  } finally { jest.useRealTimers(); }
});
