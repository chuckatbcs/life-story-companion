(function () {
  "use strict";
  // Same attribution logic as the chuckstable.com hub: keep incoming UTMs (or the referring domain)
  // for the session and pass them on to outbound Stripe/Amazon links and the email sign-up.
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var STORE = "lsc_attrib";
  function clean(v) { return String(v || "").trim().toLowerCase().replace(/[^a-z0-9._~:+\/-]/g, "-").replace(/-+/g, "-").slice(0, 100); }
  function load() { try { var s = sessionStorage.getItem(STORE); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function save(a) { try { sessionStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {} }
  var q = new URLSearchParams(location.search), incoming = {}, has = false;
  KEYS.forEach(function (k) { var v = clean(q.get(k)); if (v) { incoming[k] = v; if (k !== "utm_content" && k !== "utm_term") has = true; } });
  var attrib = null;
  // First-touch attribution is retained for this tab session.
  attrib = load();
  if (!attrib && has) { attrib = incoming; save(attrib); }
  else {
    if (!attrib) {
      attrib = {};
      try {
        if (document.referrer) {
          var rh = new URL(document.referrer).hostname.replace(/^www\./, "");
          var me = location.hostname.replace(/^www\./, "");
          if (rh && rh !== me) { attrib.utm_source = clean(rh); attrib.utm_medium = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave)\./.test("." + rh + ".") ? "organic" : "referral"; }
        }
      } catch (e) {}
      if (attrib.utm_source) save(attrib);
    }
  }
  window.lscAttribution = attrib;

  function tag(url, campaign) {
    var u = new URL(url, location.href);
    u.searchParams.set("utm_source", attrib.utm_source || "story-chuckstable");
    u.searchParams.set("utm_medium", attrib.utm_medium || "site");
    u.searchParams.set("utm_campaign", attrib.utm_campaign || campaign || "life-story-companion");
    if (attrib.utm_content) u.searchParams.set("utm_content", attrib.utm_content);
    else if (attrib.utm_source && campaign) u.searchParams.set("utm_content", "via-" + campaign);
    if (attrib.utm_term) u.searchParams.set("utm_term", attrib.utm_term);
    return u.toString();
  }
  function tracked(u) {
    var h = (u.hostname || "").replace(/^www\./, "");
    return h === "buy.stripe.com" || h === "amazon.com" || h === "amzn.to";
  }
  function apply(a) {
    try {
      var u = new URL(a.href, location.href);
      if (!tracked(u)) return;
      var campaign = /(^|\.)amazon\.com$|^amzn\.to$/.test(u.hostname.replace(/^www\./, "")) ? "books" : "life-story-companion";
      a.href = tag(u.toString(), campaign);
    } catch (e) {}
  }
  function run() { document.querySelectorAll("a[href]").forEach(apply); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  document.addEventListener("click", function (e) { var t = e.target; if (t && t.closest) { var a = t.closest("a[href]"); if (a) apply(a); } }, true);
})();
