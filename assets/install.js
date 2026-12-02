if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline setup failed.', error));
}
const installButton = document.getElementById('installApp');
if (installButton) {
  let pending;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
    installButton.hidden = false;
  });
  installButton.onclick = async () => {
    if (!pending) return;
    const prompt = pending;
    pending = null;
    installButton.hidden = true;
    await prompt.prompt();
  };
}
