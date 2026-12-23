import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';
import useReleases from './utils/useReleases';

jest.mock('./utils/useReleases', () => jest.fn());

jest.mock('./components/Navbar', () => () => <nav>NaturoSynth</nav>);
jest.mock('./pages/home', () => () => <main>Home</main>);
jest.mock('./pages/discography', () => () => <main>Discography</main>);
jest.mock('./pages/shows', () => () => <main>Shows</main>);
jest.mock('./pages/merch', () => () => <main>Merch</main>);
jest.mock('./pages/testEpk', () => () => <main>EPK</main>);

test('renders the homepage and existing navigation', () => {
  window.history.pushState({}, '', '/');
  render(<App />);
  expect(screen.getByRole('navigation')).toHaveTextContent('NaturoSynth');
  expect(screen.getByRole('main')).toHaveTextContent('Home');
});

test('retains the discography route', () => {
  window.history.pushState({}, '', '/discography');
  render(<App />);
  expect(screen.getByRole('main')).toHaveTextContent('Discography');
});

test('dedicated landing routes omit the full site navigation and use the release detail', () => {
  const release = { id: 'chance', slug: 'chance-with-you', name: 'Chance With You', release_date: '2027-01-08T05:00:00Z', presave_link: 'https://push.fm/ps/pxvocghb' };
  useReleases.mockReturnValue({ releases: [release], isLoading: false, now: Date.parse('2027-01-01') });
  window.history.pushState({}, '', '/presave/chance-with-you');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Chance With You' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
});
