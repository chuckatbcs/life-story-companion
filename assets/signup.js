(function () {
  "use strict";
  var ENDPOINT = "https://chuckstable.com/api/subscribe";
  var CONTEXT = "https://chuckstable.com/api/subscriber-context";
  var form = document.getElementById("lsc-signup-form");
  if (!form) return;
  var msg = document.getElementById("lsc-signup-msg");
  var thanks = document.getElementById("lsc-signup-thanks");
  var intent = document.getElementById("lsc-intent");
  var intentThanks = document.getElementById("lsc-intent-thanks");
  var btn = form.querySelector("button[type=submit]");
  function ga(name, params) { try { if (typeof window.gtag === "function") window.gtag("event", name, Object.assign({ transport_type: "beacon" }, params || {})); } catch (e) {} }
  function say(text, bad) { msg.textContent = text; msg.className = "signup-msg" + (bad ? " bad" : ""); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = (form.elements.email.value || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("Please enter a valid email address.", true); form.elements.email.focus(); return; }
    var a = window.lscAttribution || {};
    var payload = {
      email: email,
      project: "life-story-companion",
      website: form.elements.website ? form.elements.website.value : "",
      utm_source: a.utm_source || "", utm_medium: a.utm_medium || "", utm_campaign: a.utm_campaign || "",
      utm_content: a.utm_content || "", utm_term: a.utm_term || "",
      referrer: document.referrer || "", page_url: location.href
    };
    btn.disabled = true; say("Sending...", false);
    fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j && j.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        btn.disabled = false;
        if (!res.ok) { say(res.status === 429 ? "Too many tries just now. Please wait a few minutes and try again." : "Sorry, that didn't go through. Please check your email and try again.", true); return; }
        form.hidden = true; say("", false); thanks.hidden = false;
        ga("signup_submit", { project: "life-story-companion", utm_source: a.utm_source || "story-chuckstable" });
        // Optional intent question appears only AFTER the email is saved.
        if (res.j && res.j.token) { intent.hidden = false; wireIntent(res.j.token); }
        thanks.setAttribute("tabindex", "-1"); try { thanks.focus({ preventScroll: true }); } catch (x) {}
      })
      .catch(function () { btn.disabled = false; say("Sorry, that didn't go through. Please try again in a moment.", true); });
  });

  function wireIntent(token) {
    var buttons = intent.querySelectorAll("button[data-intent]");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        buttons.forEach(function (x) { x.disabled = true; });
        b.classList.add("picked");
        intentThanks.hidden = false;
        var choice = b.getAttribute("data-intent");
        ga("signup_intent", { intent_choice: choice });
        fetch(CONTEXT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: token, intent_choice: choice }), keepalive: true }).catch(function () {});
      });
    });
  }
})();
