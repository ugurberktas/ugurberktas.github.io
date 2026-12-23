/* =============================================
   ANALYTICS.JS — Lightweight Privacy-First Visit & Click Tracker
   ============================================= */

(function () {
  'use strict';

  var VISIT_ENDPOINT = 'https://ugurberktas-analytics.ugurberktas4455.workers.dev/visit';
  var EVENT_ENDPOINT = 'https://ugurberktas-analytics.ugurberktas4455.workers.dev/event';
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

  function postJson(endpoint, payload) {
    if (typeof window.fetch !== 'function') return;
    try {
      var request = window.fetch(endpoint, {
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

  function isHostMatch(hostname, domain) {
    return hostname === domain || hostname.slice(-(domain.length + 1)) === '.' + domain;
  }

  function isCvDownloadLink(anchor, parsedUrl) {
    if (anchor.getAttribute('data-analytics-event') === 'cv_download') {
      return true;
    }

    var id = anchor.getAttribute('id') || '';
    var langKey = anchor.getAttribute('data-lang-key') || '';
    var cvTokenPattern = /(^|[-_])cv($|[-_])/i;
    if (cvTokenPattern.test(id) || cvTokenPattern.test(langKey)) {
      return true;
    }

    var pathname = (parsedUrl.pathname || '').toLowerCase();
    var hasDownloadAttr = anchor.hasAttribute('download');
    var downloadName = (anchor.getAttribute('download') || '').toLowerCase();

    if (pathname.slice(-4) === '.pdf') {
      return true;
    }

    if (
      hasDownloadAttr &&
      (/(cv|resume|ozgecmis)/i.test(pathname) || /(cv|resume|ozgecmis|\.pdf)/i.test(downloadName))
    ) {
      return true;
    }

    return false;
  }

  function getClickEventName(anchor) {
    var rawHref = anchor.getAttribute('href');
    if (!rawHref) return null;

    var trimmedHref = rawHref.trim();
    if (!trimmedHref || trimmedHref.charAt(0) === '#' || /^mailto:|^tel:|^javascript:/i.test(trimmedHref)) {
      return null;
    }

    var parsedUrl;
    try {
      parsedUrl = new URL(trimmedHref, window.location.href);
    } catch (_) {
      return null;
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return null;
    }

    if (isCvDownloadLink(anchor, parsedUrl)) {
      return 'cv_download';
    }

    var hostname = parsedUrl.hostname.toLowerCase();
    if (isHostMatch(hostname, 'github.com')) {
      return 'github_click';
    }

    if (isHostMatch(hostname, 'linkedin.com')) {
      return 'linkedin_click';
    }

    return null;
  }

  function setupClickTracking(isInitiallyDisabled) {
    if (isInitiallyDisabled || typeof document.addEventListener !== 'function') return;

    function handleInteraction(event) {
      try {
        if (!event || event.defaultPrevented) return;
        if (event.type === 'auxclick' && event.button !== 1) return;
        if (readDisabled()) return;

        var target = event.target;
        var element = target && target.nodeType === 1 ? target : target && target.parentElement;
        if (!element || typeof element.closest !== 'function') return;

        var anchor = element.closest('a[href]');
        if (!anchor) return;

        var eventName = getClickEventName(anchor);
        if (!eventName) return;

        postJson(EVENT_ENDPOINT, { event: eventName });
      } catch (_) {
        /* Never affect link navigation or downloads */
      }
    }

    document.addEventListener('click', handleInteraction);
    document.addEventListener('auxclick', handleInteraction);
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

    postJson(VISIT_ENDPOINT, {
      ref: ref,
      referrer: getReferrerOrigin()
    });

    setupClickTracking(disabled);
  }

  try {
    init();
  } catch (_) {
    /* Never affect site functionality */
  }
})();
