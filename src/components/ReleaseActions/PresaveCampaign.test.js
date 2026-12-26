import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import PresaveCampaign from './PresaveCampaign';
import { getSpotifyPresaveOverride } from '../../utils/spotifyPresaveOverride';

const spotifyOverride = {
  campaign: 'https://push.fm/ps/test',
  authorizationUrl: 'https://push.fm/presave/12345/login',
  layout: { minWidth: 296, maxWidth: 350, imageOffset: 104, inset: 16, height: 42 }
};

const originalMatchMedia = window.matchMedia;
const originalResizeObserver = window.ResizeObserver;

let visibility;

beforeEach(() => {
  jest.useFakeTimers();
  visibility = 'visible';
  jest.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  window.matchMedia = () => ({
    matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn()
  });
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  window.matchMedia = originalMatchMedia;
  window.ResizeObserver = originalResizeObserver;
});

const spotify = () => screen.queryByRole('link', { name: /Pre-save on Spotify/ });

function beginCampaign() {
  render(<PresaveCampaign campaign={spotifyOverride.campaign} name="Test release" spotifyOverride={spotifyOverride} />);
  const frame = screen.getByTitle('Pre-save Test release on PUSH.fm');
  jest.spyOn(frame, 'getBoundingClientRect').mockReturnValue({ width: 350, height: 770 });
  fireEvent.load(frame);
  return frame;
}

function sendVisibility(value) {
  visibility = value;
  fireEvent(document, new Event('visibilitychange'));
}

test('restores the native Spotify link after returning from its new tab or a history navigation', () => {
  beginCampaign();
  act(() => jest.advanceTimersByTime(2500));
  expect(spotify()).toHaveAttribute('target', '_blank');
  fireEvent.click(spotify());
  sendVisibility('hidden');
  expect(spotify()).not.toBeInTheDocument();
  sendVisibility('visible');
  expect(spotify()).toHaveAttribute('href', spotifyOverride.authorizationUrl);
  fireEvent(window, new Event('pagehide'));
  fireEvent(window, new Event('pageshow'));
  expect(spotify()).toBeInTheDocument();
});

test.each(['focus', 'load'])('keeps the overlay disabled after iframe %s', event => {
  const frame = beginCampaign();
  act(() => jest.advanceTimersByTime(2500));
  fireEvent[event](frame);
  sendVisibility('hidden');
  sendVisibility('visible');
  fireEvent(window, new Event('pageshow'));
  expect(spotify()).not.toBeInTheDocument();
});

test('shows the campaign and the native action together after the first frame has settled', () => {
  beginCampaign();
  const section = screen.getByRole('region', { name: 'Test release' });
  act(() => jest.advanceTimersByTime(2499));
  expect(section).toHaveClass('presave-campaign--initial-pending');
  expect(spotify()).not.toBeInTheDocument();

  act(() => jest.advanceTimersByTime(1));
  expect(section).not.toHaveClass('presave-campaign--initial-pending');
  expect(spotify()).toBeInTheDocument();
});
test('activates only for the configured release and campaign on the public site', () => {
  const release = { slug: 'chance-with-you' };
  const campaign = 'https://push.fm/ps/pxvocghb';
  expect(getSpotifyPresaveOverride(release, campaign, 'www.naturosynth.com')).toMatchObject({
    authorizationUrl: 'https://push.fm/presave/95301/login'
  });
  expect(getSpotifyPresaveOverride(release, campaign, 'naturosynth.com')).toBeTruthy();
  expect(getSpotifyPresaveOverride(release, campaign, 'preview.vercel.app')).toBeNull();
  expect(getSpotifyPresaveOverride(release, 'https://push.fm/ps/other', 'www.naturosynth.com')).toBeNull();
  expect(getSpotifyPresaveOverride({ slug: 'other' }, campaign, 'www.naturosynth.com')).toBeNull();
});