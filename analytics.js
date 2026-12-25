(() => {
  const id = 'G-LSVTY34F45';
  const key = 'portfolio-analytics-consent';
  const banner = document.getElementById('analytics-banner');
  let loaded = false;
  let choice = null;
  try { choice = localStorage.getItem(key); } catch {}
  function start() {
    if (loaded) return;
    loaded = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', id, {allow_google_signals: false, allow_ad_personalization_signals: false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function save(value) {
    choice = value;
    try { localStorage.setItem(key, value); } catch {}
    banner.hidden = true;
    if (value === 'yes') { start(); return; }
    window['ga-disable-' + id] = true;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_')) {
        for (const domain of ['', '; domain=' + location.hostname]) {
          document.cookie = name + '=; Max-Age=0; path=/' + domain;
        }
      }
    }
    if (loaded) location.reload();
  }
  document.getElementById('analytics-accept').addEventListener('click', () => save('yes'));
  document.getElementById('analytics-reject').addEventListener('click', () => save('no'));
  document.getElementById('analytics-settings').addEventListener('click', () => { banner.hidden = false; });
  if (choice === 'yes') start();
  else if (choice !== 'no') banner.hidden = false;
})();
