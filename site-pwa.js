window.addEventListener(
  'load',
  () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(new URL('service-worker.js', import.meta.url))
        .catch(() => undefined);
    }
  },
  { once: true },
);

const installButton = document.querySelector('[data-pwa-install]');
if (installButton) {
  let installPrompt;

  function hideInstallButton() {
    installPrompt = undefined;
    installButton.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener('click', () => {
    const prompt = installPrompt;
    if (!prompt) return;
    hideInstallButton();
    prompt.prompt().catch(() => undefined);
  });

  window.addEventListener('appinstalled', hideInstallButton);
}
