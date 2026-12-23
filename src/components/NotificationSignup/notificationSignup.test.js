import fs from 'fs';
import path from 'path';

const read = file => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const embed = 'https://tally.so/embed/7XlZ72?alignLeft=0&hideTitle=1&transparentBackground=1&dynamicHeight=1';

afterEach(() => {
  delete window.Tally;
  delete window.NaturoSynthSignup;
  document.querySelector('script[src="https://tally.so/widgets/embed.js"]')?.remove();
  document.querySelectorAll('iframe').forEach(frame => frame.remove());
});

test('static drop and React shell load the same form integration', () => {
  const drop = new DOMParser().parseFromString(read('public/drop/index.html'), 'text/html');
  expect(drop.querySelector('iframe').title).toBe('NaturoSynth Song Drop Waitlist');
  expect(drop.querySelector('iframe').getAttribute('height')).toBe('550');
  expect(drop.querySelector('script[src="/notification-signup.js"]')).not.toBeNull();
  expect(read('public/drop/index.html')).toContain('NaturoSynthSignup.mount(document.getElementById("notification-signup-frame"))');
  expect(read('public/index.html')).toContain('%PUBLIC_URL%/notification-signup.js');

  window.eval(read('public/notification-signup.js'));
  window.Tally = { loadEmbeds: jest.fn() };
  const first = document.createElement('iframe');
  const second = document.createElement('iframe');
  document.body.append(first, second);
  window.NaturoSynthSignup.mount(first);
  window.NaturoSynthSignup.mount(second);
  expect(window.NaturoSynthSignup.formUrl).toBe('https://tally.so/r/7XlZ72');
  expect(first.getAttribute('data-tally-src')).toBe(embed);
  expect(second.getAttribute('data-tally-src')).toBe(embed);
  expect(window.Tally.loadEmbeds).toHaveBeenCalledTimes(2);
});

test('widget failure loads the original form URL and later remounts still work', () => {
  window.eval(read('public/notification-signup.js'));
  const first = document.createElement('iframe');
  document.body.appendChild(first);
  window.NaturoSynthSignup.mount(first);
  const script = document.querySelector('script[src="https://tally.so/widgets/embed.js"]');
  script.dispatchEvent(new Event('error'));
  expect(first.getAttribute('src')).toBe(embed);
  const second = document.createElement('iframe');
  document.body.appendChild(second);
  window.NaturoSynthSignup.mount(second);
  expect(second.getAttribute('src')).toBe(embed);
});

test('Vercel rewrite configuration targets both landing URLs without rewriting static drop files', () => {
  const config = JSON.parse(read('vercel.json'));
  expect(config.rewrites).toEqual([
    { source: '/presave', destination: '/index.html' },
    { source: '/presave/:slug', destination: '/index.html' }
  ]);
});
