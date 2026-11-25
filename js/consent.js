/* ============================================================
   Progressive People - consent.js
   Cookie banner and "Cookie settings" for Google Tag Manager and
   Google Analytics (Google Consent Mode v2).

   The inline script at the top of every page's <head> sets all
   Google consent types to "denied" and re-applies a saved choice
   before Tag Manager loads. This file shows the banner when there
   is no saved choice, saves what the visitor picks, tells Google's
   tags, and pushes a "cookie_consent_update" event that GTM
   triggers can use for non-Google tags.

   Any element with data-cookie-settings reopens the choices.
   ============================================================ */

(function () {
  'use strict';

  var KEY = 'pp-consent';
  // Ask again after 12 months. Keep in step with the <head> script.
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000;

  window.dataLayer = window.dataLayer || [];
  var gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  var banner = null;
  var opener = null;

  function readChoice() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.v === 1 && Date.now() - c.t < MAX_AGE) {
        return { analytics: !!c.analytics, marketing: !!c.marketing };
      }
    } catch (e) {}
    return null;
  }

  function saveChoice(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, t: Date.now(), analytics: choice.analytics, marketing: choice.marketing
      }));
    } catch (e) {}

    var a = choice.analytics ? 'granted' : 'denied';
    var m = choice.marketing ? 'granted' : 'denied';
    gtag('consent', 'update', {
      analytics_storage: a,
      ad_storage: m,
      ad_user_data: m,
      ad_personalization: m
    });
    window.dataLayer.push({ event: 'cookie_consent_update', consent_analytics: a, consent_marketing: m });

    // Withdrawing consent also removes what was set under it.
    if (!choice.analytics) deleteCookies(/^(_ga|_ga_.+|_gid|_gat.*)$/);
    if (!choice.marketing) deleteCookies(/^(_gcl_.+)$/);
  }

  function deleteCookies(pattern) {
    var parts = location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push('.' + parts.slice(i).join('.'));

    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!pattern.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' +
          (domain ? '; domain=' + domain : '');
      });
    });
  }

  function pref(name, label, text, locked) {
    return '<label class="cookie-pref">' +
      '<input type="checkbox" name="' + name + '"' + (locked ? ' checked disabled' : '') + ' />' +
      '<span><strong>' + label + '</strong> ' + text + '</span>' +
      '</label>';
  }

  function build() {
    var policyLink = document.querySelector('a[href$="cookie-policy"]');
    var policyHref = policyLink ? policyLink.getAttribute('href') : 'cookie-policy';

    var el = document.createElement('section');
    el.className = 'cookie-banner';
    el.setAttribute('aria-labelledby', 'cookie-banner-title');
    el.hidden = true;
    el.innerHTML =
      '<p class="cookie-banner__title" id="cookie-banner-title">Cookies on this site</p>' +
      '<p class="cookie-banner__text">We&rsquo;d like to use analytics cookies to see how people use this site, so we can improve it. ' +
        'They are only set if you accept. See our <a href="' + policyHref + '">Cookie Policy</a>.</p>' +
      '<div class="cookie-banner__prefs" id="cookie-banner-prefs" hidden>' +
        pref('necessary', 'Strictly necessary', 'Always on. Keeps the site secure and our forms working.', true) +
        pref('analytics', 'Analytics', 'Google Analytics: which pages are visited and how people find us.') +
        pref('marketing', 'Marketing', 'Measuring our advertising, such as LinkedIn or Google Ads. Not used at present.') +
      '</div>' +
      '<div class="cookie-banner__actions">' +
        '<button type="button" class="btn btn--primary" data-consent-action="accept">Accept all</button>' +
        '<button type="button" class="btn btn--primary" data-consent-action="reject">Reject all</button>' +
        '<button type="button" class="btn btn--outline-light" data-consent-action="save" hidden>Save my choices</button>' +
        '<button type="button" class="cookie-banner__manage" data-consent-action="manage" aria-expanded="false" aria-controls="cookie-banner-prefs">Manage settings</button>' +
      '</div>';

    el.addEventListener('click', function (event) {
      var button = event.target.closest('[data-consent-action]');
      if (!button) return;
      var action = button.getAttribute('data-consent-action');
      if (action === 'manage') return showPrefs(true);
      if (action === 'accept') saveChoice({ analytics: true, marketing: true });
      if (action === 'reject') saveChoice({ analytics: false, marketing: false });
      if (action === 'save') {
        saveChoice({
          analytics: el.querySelector('input[name="analytics"]').checked,
          marketing: el.querySelector('input[name="marketing"]').checked
        });
      }
      hide();
    });

    // First in the page so keyboard and screen-reader users reach it straight away.
    document.body.insertBefore(el, document.body.firstChild);
    return el;
  }

  function showPrefs(moveFocus) {
    banner.querySelector('.cookie-banner__prefs').hidden = false;
    banner.querySelector('[data-consent-action="save"]').hidden = false;
    var manage = banner.querySelector('[data-consent-action="manage"]');
    manage.hidden = true;
    manage.setAttribute('aria-expanded', 'true');
    if (moveFocus) banner.querySelector('input[name="analytics"]').focus();
  }

  function show(withPrefs) {
    if (!banner) banner = build();
    var choice = readChoice() || { analytics: false, marketing: false };
    banner.querySelector('input[name="analytics"]').checked = choice.analytics;
    banner.querySelector('input[name="marketing"]').checked = choice.marketing;
    banner.hidden = false;
    if (withPrefs) showPrefs(true);
    // Next frame, so the slide-in transition runs.
    requestAnimationFrame(function () { banner.classList.add('is-visible'); });
  }

  function hide() {
    banner.classList.remove('is-visible');
    banner.hidden = true;
    if (opener) {
      opener.focus();
      opener = null;
    }
  }

  function init() {
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-cookie-settings]');
      if (!trigger) return;
      event.preventDefault();
      opener = trigger;
      show(true);
    });

    if (!readChoice()) show(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
