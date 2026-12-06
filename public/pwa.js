/*
 * Installable-app helper, loaded on every page.
 *
 * It registers the service worker, shows a small notice when a new deploy
 * is ready (the page reloads once the reader accepts), and drives the
 * footer's install button: the button stays hidden until the browser offers
 * installation (beforeinstallprompt) or the device is iOS, where it explains
 * Share -> Add to Home Screen instead. When the app already runs installed
 * (display-mode: standalone) the button stays hidden. State is written to
 * <html data-pwa>, so the styles decide what is shown and a re-rendered
 * footer keeps the right state.
 */
(function () {
  var SW_URL = '/sw.js';
  var SCOPE = '/';
  var TEXT = {
    pl: {
      update: 'Dostępna jest nowa wersja aplikacji.',
      reload: 'Odśwież',
      ios: 'Aby zainstalować: stuknij Udostępnij, a potem „Do ekranu początkowego”.',
      close: 'Zamknij',
    },
    en: {
      update: 'A new version of the app is available.',
      reload: 'Reload',
      ios: 'To install: tap Share, then Add to Home Screen.',
      close: 'Close',
    },
  };
  var root = document.documentElement;
  var standaloneQuery = window.matchMedia('(display-mode: standalone)');
  var deferredPrompt = null;
  var ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function text() {
    return (root.lang || 'pl').toLowerCase().indexOf('pl') === 0 ? TEXT.pl : TEXT.en;
  }

  function installed() {
    return standaloneQuery.matches || navigator.standalone === true;
  }

  function setState() {
    var state = installed() ? '' : deferredPrompt ? 'prompt' : ios ? 'ios' : '';
    if (state) root.setAttribute('data-pwa', state);
    else root.removeAttribute('data-pwa');
  }

  function notice(message, actionLabel, onAction) {
    var old = document.querySelector('.pwa-toast');
    if (old) old.remove();
    var box = document.createElement('div');
    box.className = 'pwa-toast';
    box.setAttribute('role', 'status');
    var label = document.createElement('p');
    label.textContent = message;
    box.appendChild(label);
    if (actionLabel) {
      var action = document.createElement('button');
      action.type = 'button';
      action.className = 'pwa-toast-action';
      action.textContent = actionLabel;
      action.addEventListener('click', onAction);
      box.appendChild(action);
    }
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'pwa-toast-close';
    close.setAttribute('aria-label', text().close);
    close.textContent = '×';
    close.addEventListener('click', function () {
      box.remove();
    });
    box.appendChild(close);
    document.body.appendChild(box);
    return box;
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    setState();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    setState();
  });

  if (standaloneQuery.addEventListener) standaloneQuery.addEventListener('change', setState);

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-pwa-install]');
    if (!button) return;
    if (deferredPrompt) {
      var prompt = deferredPrompt;
      deferredPrompt = null;
      prompt.prompt();
      prompt.userChoice.then(setState, setState);
    } else if (ios && !installed()) {
      notice(text().ios);
    }
  });

  setState();

  if (!('serviceWorker' in navigator)) return;
  var refreshing = false;
  var accepted = false;

  function offerUpdate(worker) {
    notice(text().update, text().reload, function () {
      accepted = true;
      worker.postMessage('skip-waiting');
    });
  }

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!accepted || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', function () {
    navigator.serviceWorker
      .register(SW_URL, { scope: SCOPE, updateViaCache: 'none' })
      .then(function (registration) {
        if (registration.waiting && navigator.serviceWorker.controller)
          offerUpdate(registration.waiting);
        registration.addEventListener('updatefound', function () {
          var worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller)
              offerUpdate(worker);
          });
        });
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') registration.update().catch(function () {});
        });
      })
      .catch(function () {});
  });
})();
