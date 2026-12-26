// Each override is tied to a measured campaign and its verified Spotify entry.
const spotifyPresaveOverrides = {
  'chance-with-you': {
    campaign: 'https://push.fm/ps/pxvocghb',
    authorizationUrl: 'https://push.fm/presave/95301/login',
    layout: { minWidth: 296, maxWidth: 350, imageOffset: 104, inset: 16, height: 42 }
  }
};

export function getSpotifyPresaveOverride(release, campaign, hostname) {
  if (hostname !== 'naturosynth.com' && hostname !== 'www.naturosynth.com') return null;
  const config = spotifyPresaveOverrides[release?.slug];
  return config && config.campaign === campaign ? config : null;
}
