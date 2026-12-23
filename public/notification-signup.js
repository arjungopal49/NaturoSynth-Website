/* Shared by the static /drop page and React notification signup. */
(function () {
  const formUrl = 'https://tally.so/r/7XlZ72';
  const embedUrl = 'https://tally.so/embed/7XlZ72?alignLeft=0&hideTitle=1&transparentBackground=1&dynamicHeight=1';
  const widgetUrl = 'https://tally.so/widgets/embed.js';

  function mount(frame) {
    if (!frame) return;
    frame.setAttribute('data-tally-src', embedUrl);

    if (window.Tally && typeof window.Tally.loadEmbeds === 'function') {
      window.Tally.loadEmbeds();
      return;
    }

    function fallback() {
      if (frame.isConnected && !frame.getAttribute('src')) frame.src = embedUrl;
    }

    let script = document.querySelector('script[src="' + widgetUrl + '"]');
    function initialize() {
      if (window.Tally && typeof window.Tally.loadEmbeds === 'function') window.Tally.loadEmbeds();
      else fallback();
    }
    if (!script) {
      script = document.createElement('script');
      script.src = widgetUrl;
      script.async = true;
      script.addEventListener('load', () => { script.dataset.signupStatus = 'loaded'; initialize(); }, { once: true });
      script.addEventListener('error', () => { script.dataset.signupStatus = 'failed'; fallback(); }, { once: true });
      document.body.appendChild(script);
    } else if (script.dataset.signupStatus) {
      initialize();
    } else {
      // Multiple mounts may wait for the same script.
      script.addEventListener('load', initialize, { once: true });
      script.addEventListener('error', fallback, { once: true });
    }
  }

  window.NaturoSynthSignup = { formUrl, embedUrl, mount };
})();
