/* =============================================
   ANALYTICS.JS — Lightweight Privacy-First Visit Tracker
   ============================================= */

(function () {
  'use strict';

  var ENDPOINT = 'https://ugurberktas-analytics.ugurberktas4455.workers.dev/visit';
  var DISABLE_KEY = 'ub-analytics-disabled';

  function readDisabled() {
    try {
      return window.localStorage.getItem(DISABLE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeDisabled(disabled) {
    try {
      if (disabled) {
        window.localStorage.setItem(DISABLE_KEY, '1');
      } else {
        window.localStorage.removeItem(DISABLE_KEY);
      }
    } catch (_) {
      /* Ignore storage access errors */
    }
  }

  function getReferrerOrigin() {
    if (!document.referrer) return null;
    try {
      var parsed = new URL(document.referrer);
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.origin &&
        parsed.origin !== 'null'
      ) {
        return parsed.origin;
      }
    } catch (_) {
      /* Ignore malformed referrer values */
    }
    return null;
  }

  function cleanAddressBar(url) {
    try {
      if (window.history && typeof window.history.replaceState === 'function') {
        var search = url.searchParams.toString();
        var nextUrl = url.pathname + (search ? '?' + search : '') + url.hash;
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    } catch (_) {
      /* Ignore history API errors */
    }
  }

  function sendVisit(payload) {
    if (typeof window.fetch !== 'function') return;
    try {
      var request = window.fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        keepalive: true,
        credentials: 'omit'
      });

      if (request && typeof request.catch === 'function') {
        request.catch(function () {
          /* Silently ignore unreachable API or network errors */
        });
      }
    } catch (_) {
      /* Silently ignore synchronous fetch errors */
    }
  }

  function init() {
    if (window.__ubAnalyticsSent) return;
    window.__ubAnalyticsSent = true;

    var url = new URL(window.location.href);
    var params = url.searchParams;
    var shouldCleanUrl = false;
    var disabled = readDisabled();

    if (params.has('ben')) {
      var benValue = params.get('ben');
      disabled = !(benValue !== null && benValue.trim() === '0');
      writeDisabled(disabled);
      params.delete('ben');
      shouldCleanUrl = true;
    }

    var ref = null;
    if (params.has('ref')) {
      var rawRef = params.get('ref');
      var trimmedRef = rawRef ? rawRef.trim() : '';
      if (trimmedRef) {
        ref = trimmedRef;
      }
      params.delete('ref');
      shouldCleanUrl = true;
    }

    if (shouldCleanUrl) {
      cleanAddressBar(url);
    }

    if (disabled) return;

    sendVisit({
      ref: ref,
      referrer: getReferrerOrigin()
    });
  }

  try {
    init();
  } catch (_) {
    /* Never affect site functionality */
  }
})();
