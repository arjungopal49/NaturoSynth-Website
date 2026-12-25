const { spawnSync } = require('node:child_process');

const isPhonePreview = process.env.VERCEL_ENV === 'preview' &&
  process.env.VERCEL_GIT_COMMIT_REF === 'preview/presave-spotify-phone';
const previewHosts = isPhonePreview
  ? [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean).join(',')
  : '';

const result = spawnSync(process.execPath, [require.resolve('react-scripts/bin/react-scripts.js'), 'build'], {
  stdio: 'inherit',
  env: { ...process.env, REACT_APP_PRESAVE_PREVIEW_HOSTS: previewHosts }
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
