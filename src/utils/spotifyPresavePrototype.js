// Local prototype data: each entry is tied to a measured campaign layout and
// to that campaign's verified Spotify service authorization URL.
const spotifyPresavePrototypes = {
  'chance-with-you': {
    campaign: 'https://push.fm/ps/pxvocghb',
    authorizationUrl: 'https://push.fm/presave/95301/login',
    layout: { minWidth: 296, maxWidth: 350, imageOffset: 104, inset: 16, height: 42 }
  }
};

export function getSpotifyPresavePrototype(release, campaign, search) {
  // A cross-origin iframe cannot report its current confirmation or error state.
  // The overlay is restricted to an explicitly requested local or preview test.
  const previewHosts = (process.env.REACT_APP_PRESAVE_PREVIEW_HOSTS || '').split(',');
  const previewHost = previewHosts.includes(window.location.hostname);
  if ((process.env.NODE_ENV !== 'development' && !previewHost) ||
      new URLSearchParams(search).get('spotify-overlay-test') !== '1') return null;

  const config = spotifyPresavePrototypes[release?.slug];
  return config && config.campaign === campaign ? config : null;
}

