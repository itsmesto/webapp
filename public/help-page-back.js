(() => {
  'use strict';

  function returnToApp(event) {
    let fromWorkspace = false;
    try {
      const previous = new URL(document.referrer);
      fromWorkspace = previous.origin === location.origin &&
        (previous.pathname === '/' || previous.pathname === '/index.html');
    } catch (_) {}

    if (fromWorkspace && history.length > 1) {
      event?.preventDefault();
      history.back();
    } else if (!event) {
      location.assign('./');
    }
  }

  document.querySelectorAll('[data-back-to-app]').forEach(link => {
    link.addEventListener('click', returnToApp);
  });

  // MainActivity calls this on Android Back. Returning true keeps the app open.
  window.invoiceyHandleBack = () => {
    returnToApp();
    return true;
  };
})();
