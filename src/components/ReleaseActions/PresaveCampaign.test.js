import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import PresaveCampaign from './PresaveCampaign';

const prototype = {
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
  render(<PresaveCampaign campaign={prototype.campaign} name="Test release" prototype={prototype} />);
  const frame = screen.getByTitle('Pre-save Test release on PUSH.fm');
  jest.spyOn(frame, 'getBoundingClientRect').mockReturnValue({ width: 350, height: 770 });
  fireEvent.load(frame);
  act(() => jest.advanceTimersByTime(2500));
  return frame;
}

function sendVisibility(value) {
  visibility = value;
  fireEvent(document, new Event('visibilitychange'));
}

test('restores the native Spotify link after returning from its new tab or a history navigation', () => {
  beginCampaign();
  expect(spotify()).toHaveAttribute('target', '_blank');
  fireEvent.click(spotify());
  sendVisibility('hidden');
  expect(spotify()).not.toBeInTheDocument();
  sendVisibility('visible');
  expect(spotify()).toHaveAttribute('href', prototype.authorizationUrl);
  fireEvent(window, new Event('pagehide'));
  fireEvent(window, new Event('pageshow'));
  expect(spotify()).toBeInTheDocument();
});

test.each(['focus', 'load'])('keeps the overlay disabled after iframe %s', event => {
  const frame = beginCampaign();
  fireEvent[event](frame);
  sendVisibility('hidden');
  sendVisibility('visible');
  fireEvent(window, new Event('pageshow'));
  expect(spotify()).not.toBeInTheDocument();
});
