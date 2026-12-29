/* Vid Flow Productions — site script.
   No cookies, no trackers, no storage, nothing loaded from other websites. */
(function () {
  "use strict";

  /* ---------------------------------------------------------------------------
     SETTINGS — the only two lines you normally need to change.
     CONTACT_EMAIL: where enquiries go (also shown on the pages).
     FORM_ENDPOINT: leave "" to open the visitor's own email app with the
     enquiry filled in. Set it to a form-handling URL that accepts a JSON POST
     to send enquiries straight from the page instead.
     ------------------------------------------------------------------------- */
  var CONTACT_EMAIL = "business@vidflow.co.in";
  var FORM_ENDPOINT = "";

  var doc = document;
  doc.documentElement.classList.add("js");

  /* keep every visible address in step with CONTACT_EMAIL */
  each(doc.querySelectorAll("[data-contact-email]"), function (el) {
    if (el.tagName === "A") el.setAttribute("href", "mailto:" + CONTACT_EMAIL);
    el.textContent = CONTACT_EMAIL;
  });

  /* footer year */
  each(doc.querySelectorAll("[data-year]"), function (el) {
    var y = new Date().getFullYear();
    if (y >= 2026) el.textContent = String(y);
  });

  initDemo(doc.querySelector("[data-demo]"));
  initForm(doc.querySelector("[data-contact-form]"));

  /* ===================================================================== */

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---- hero demo: one product, three opening hooks -------------------- */
  function initDemo(demo) {
    if (!demo) return;
    var hooks = demo.querySelectorAll("[data-hook]");
    var bars = demo.querySelectorAll(".phone__bars i");
    var meta = demo.querySelector("[data-hook-meta]");
    var live = demo.querySelector("[data-demo-live]");
    var toggle = demo.querySelector("[data-demo-toggle]");
    var toggleLabel = demo.querySelector("[data-toggle-label]");
    var next = demo.querySelector("[data-demo-next]");
    var screen = demo.querySelector(".phone__screen");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var HOOK_MS = 3600;
    var index = 0;
    var playing = !reduce;
    var onScreen = true;
    var hovering = false;
    var timer = null;

    demo.style.setProperty("--hook-time", HOOK_MS / 1000 + "s");

    function render(announce) {
      each(hooks, function (h, k) { h.hidden = k !== index; });
      each(bars, function (b, k) {
        b.className = "";
        if (k < index) b.className = "done";
        if (k === index) {
          void b.offsetWidth; /* restart the fill animation */
          b.className = running() ? "on" : "done";
        }
      });
      var kind = hooks[index].getAttribute("data-kind");
      var text = hooks[index].textContent;
      if (meta) meta.textContent = "Hook " + (index + 1) + " of " + hooks.length + " · " + kind;
      if (announce && live) live.textContent = "Hook " + (index + 1) + " of " + hooks.length + ", " + kind + ": " + text;
    }

    function running() { return playing && onScreen && !hovering && !doc.hidden; }

    function schedule() {
      clearTimeout(timer);
      if (running()) timer = setTimeout(function () { go(index + 1, false); }, HOOK_MS);
    }

    function go(n, announce) {
      index = (n + hooks.length) % hooks.length;
      render(announce);
      schedule();
    }

    function setPlaying(p) {
      playing = p;
      demo.classList.toggle("is-paused", !p);
      if (toggle) {
        toggle.classList.toggle("is-paused", !p);
        if (toggleLabel) toggleLabel.textContent = p ? "Pause" : "Play";
      }
      render(false);
      schedule();
    }

    if (toggle) toggle.addEventListener("click", function () { setPlaying(!playing); });
    if (next) next.addEventListener("click", function () { go(index + 1, true); });
    if (screen) screen.addEventListener("click", function () { go(index + 1, false); });

    /* pause while the pointer rests on the phone, and when it is off screen */
    var phone = demo.querySelector(".phone");
    if (phone && window.matchMedia && window.matchMedia("(hover: hover)").matches) {
      phone.addEventListener("mouseenter", function () { hovering = true; render(false); schedule(); });
      phone.addEventListener("mouseleave", function () { hovering = false; render(false); schedule(); });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var was = onScreen;
        onScreen = entries[0].isIntersecting;
        if (onScreen !== was) { render(false); schedule(); }
      }).observe(demo);
    }
    doc.addEventListener("visibilitychange", function () { render(false); schedule(); });

    setPlaying(playing);
  }

  /* ---- enquiry form ---------------------------------------------------- */
  function initForm(form) {
    if (!form) return;
    form.noValidate = true;

    var f = form.elements;
    var status = form.querySelector("[data-form-status]");
    var note = form.querySelector("[data-form-note]");
    var submit = form.querySelector("button[type=submit]");
    var submitText = submit ? submit.textContent : "";

    if (note) {
      note.textContent = FORM_ENDPOINT
        ? "We reply by email from " + CONTACT_EMAIL + ". Nothing is stored on this site."
        : "This opens your email app with your enquiry filled in. Nothing is stored on this site.";
    }

    /* a prompt that fits the chosen service */
    var hints = {
      "": "What is it for, where will it run, how many videos, and when do you need them?",
      "Video production": "What is the video for, where will it run, how long should it be, and when do you need it?",
      "AI films and AI video": "What should the videos show, how many versions, which platforms, and by when?",
      "UGC content": "What is the product, which platforms, how many hooks or versions, and by when?",
      "Influencer marketing": "What is the product, which audience or cities, what budget for creators, and which dates?",
      "A mix, or not sure yet": "What are you trying to achieve, where will it run, and when do you need it?"
    };
    function updateHint() { f.message.placeholder = hints[f.service.value] || hints[""]; }
    f.service.addEventListener("change", updateHint);

    /* "Ask about …" links pick the service for the visitor */
    each(doc.querySelectorAll("[data-service]"), function (a) {
      a.addEventListener("click", function () {
        f.service.value = a.getAttribute("data-service");
        updateHint();
      });
    });

    var rules = {
      name: function (v) { return v.length >= 2 ? "" : "Please add your name."; },
      email: function (v) {
        if (!v) return "Please add your work email.";
        if (v.indexOf("@") < 0) return "An email address needs an @, like you@yourbrand.com.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "That email address looks incomplete. Check the part after the @.";
      },
      phone: function (v) {
        if (!v) return "";
        var digits = v.replace(/\D/g, "");
        return /^[0-9+()\-.\s]+$/.test(v) && digits.length >= 7 && digits.length <= 15
          ? "" : "That phone number looks incomplete. Leave it blank if you prefer email.";
      },
      message: function (v) { return v.length >= 10 ? "" : "Tell us a little about what you need."; },
      consent: function (v, el) { return el.checked ? "" : "Please tick the box so we can reply to you."; }
    };

    function check(el) {
      var rule = rules[el.name];
      if (!rule) return true;
      var msg = rule((el.value || "").trim(), el);
      var err = doc.getElementById(el.id + "-err");
      if (msg) {
        el.setAttribute("aria-invalid", "true");
        if (err) { err.textContent = msg; err.hidden = false; }
        return false;
      }
      el.removeAttribute("aria-invalid");
      if (err) { err.textContent = ""; err.hidden = true; }
      return true;
    }

    /* once a field has been flagged, re-check it as the visitor fixes it */
    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true") check(e.target);
    });
    form.addEventListener("change", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true") check(e.target);
    });

    function say(kind, nodes) {
      status.className = "form__status" + (kind ? " is-" + kind : "");
      status.textContent = "";
      (nodes || []).forEach(function (n) {
        status.appendChild(typeof n === "string" ? doc.createTextNode(n) : n);
      });
    }
    function mailLink() {
      var a = doc.createElement("a");
      a.href = "mailto:" + CONTACT_EMAIL;
      a.textContent = CONTACT_EMAIL;
      return a;
    }

    function value(name) { return (f[name].value || "").trim(); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      say("", []);

      var firstBad = null;
      ["name", "email", "phone", "message", "consent"].forEach(function (n) {
        if (!check(f[n]) && !firstBad) firstBad = f[n];
      });
      if (firstBad) {
        say("err", ["Please check the fields marked below."]);
        firstBad.focus();
        return;
      }

      var thanks = ["Thank you. Your enquiry has reached us, and we’ll reply by email from ", mailLink(), ". Team Vid Flow"];

      /* honeypot: people never fill this in; bots do */
      if (value("website")) { form.reset(); updateHint(); say("ok", thanks); return; }

      var data = {
        name: value("name"),
        email: value("email"),
        phone: value("phone"),
        company: value("company"),
        service: value("service"),
        budget: value("budget"),
        message: value("message"),
        page: window.location.href,
        submitted_at: new Date().toISOString()
      };

      if (FORM_ENDPOINT) {
        send(data, thanks);
      } else {
        openEmailApp(data);
      }
    });

    function send(data, thanks) {
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      submit.disabled = true;
      submit.textContent = "Sending your enquiry…";
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        form.reset();
        updateHint();
        say("ok", thanks);
      }).catch(function () {
        say("err", ["That didn’t go through. Please try again, or write to ", mailLink(), "."]);
      }).then(function () {
        clearTimeout(t);
        submit.disabled = false;
        submit.textContent = submitText;
        status.focus();
      });
    }

    function openEmailApp(data) {
      var service = data.service || "General enquiry";
      var body = [
        "Name: " + data.name,
        "Work email: " + data.email,
        "Phone: " + (data.phone || "-"),
        "Company or brand: " + (data.company || "-"),
        "Service: " + service,
        "Budget: " + (data.budget || "Not sure yet"),
        "",
        "Message:",
        data.message,
        "",
        "Sent from the enquiry form at " + data.page
      ].join("\r\n");
      var url = "mailto:" + CONTACT_EMAIL +
        "?subject=" + encodeURIComponent("Enquiry — " + service) +
        "&body=" + encodeURIComponent(body);
      window.location.href = url;
      say("ok", ["Your email app should now be open with your enquiry filled in. Press send there to reach us. Nothing opened? Write to ", mailLink(), "."]);
      status.focus();
    }
  }
})();
