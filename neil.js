/* Neil the Nightcrawler, drop-in visitor for Lotion Network / Farmer Bob pages.
 *
 * Neil is the nine-foot road-crew nightcrawler from Glen Rose (same drawing as brainnetwork.us).
 * Every now and then he pokes up out of the bottom of the page, says "Oh hey, wow, didn't know you
 * were here", and leaves. Sometimes he leaves a bottle of Sandwich Lotion behind, and sometimes the
 * bottle is all you find. The bottle links to another corner of the universe.
 *
 * Rules it keeps:
 *  - Rare: first chance 25-80 s after load, 40% odds, then a fresh chance every 3-6 min, at most
 *    3 visits per page view, and at least 8 minutes between visits on a site.
 *  - Out of the way: never covers buttons, links, fields, canvases, videos or iframes; Neil himself
 *    ignores taps; he waits while you type, while the tab is hidden, or while something is fullscreen.
 *  - Dismissable: the x on his bubble sends him home and keeps him away for 6 hours on that site.
 *  - Reduced motion: he fades in and out in place, no crawling, no dirt.
 *  - No sound, no network requests, no tracking. The only thing stored is the time of his last
 *    visit in this site's localStorage (key "neil-nightcrawler").
 *
 * Options on the script tag:  data-lore-url, data-lore-label (where the bottle links).
 * Testing: add ?neil=now (visit now), ?neil=bottle (bottle only), ?neil=off (no Neil this page view).
 */
(function () {
  "use strict";
  if (window.__neilNightcrawler) return;
  window.__neilNightcrawler = true;

  var script = document.currentScript || {};
  var ds = script.dataset || {};
  var LORE_URL = ds.loreUrl || "https://brainnetwork.us/";
  var LORE_LABEL = ds.loreLabel || "brainnetwork.us";

  var KEY = "neil-nightcrawler";
  var COOLDOWN = 8 * 60 * 1000;
  var DISMISS_COOLDOWN = 6 * 60 * 60 * 1000;
  var ODDS = 0.4;
  var BOTTLE_ODDS = 0.35;      // he leaves a bottle on his way out
  var BOTTLE_ONLY_ODDS = 0.15; // you missed him; only the bottle is there
  var MAX_VISITS = 3;

  var param = (new URLSearchParams(location.search).get("neil") || "").toLowerCase();
  if (param === "off") return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visits = 0, busy = false, bottleOut = false, stopped = false;

  var HOST_LINES = {
    "callsign.works": "Just checking the ground wave for Bob.",
    "cranium.solutions": "Nobody tell me where the tonic came from.",
    "chickengpt.net": "I'm road crew. I've always been road crew.",
    "therealeddie.com": "Eddie says the cable spaghetti's nice this time of year."
  };
  var host = location.hostname.replace(/^www\./, "");
  var OPENERS = [
    ["Oh. Hey.", "Wow. Didn't know you were here."],
    ["Oh hey. Wow.", "Didn't know anybody was up here."],
    ["Whoa. Wrong tunnel.", "Didn't know you were here."],
    ["Oh! Hey.", "Don't mind me. Running cable for Bob."]
  ];
  var CLOSERS = ["I'll go ahead and go now.", "I'll just... yeah. I'll go now.", "Okay. I'll go ahead and go."];

  function now() { return Date.now(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function store() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function allowedNow() {
    var s = store();
    return now() >= (s.next || 0);
  }
  function mark(ms) { save({ next: now() + ms }); }

  // "typing" = a key or text input in the last 20 seconds (a field that is only focused, like an
  // autofocused chat box, does not keep him away)
  var lastKey = 0;
  ["keydown", "input", "compositionupdate"].forEach(function (ev) {
    document.addEventListener(ev, function () { lastKey = now(); }, true);
  });
  function typing() { return now() - lastKey < 20000; }
  function quietMoment() {
    return !document.hidden && !document.fullscreenElement && !typing();
  }

  /* Is there anything tappable or playable under this rectangle? */
  var BUSY_SEL = "a,button,input,textarea,select,label,summary,[role=button],[role=link],[onclick],[tabindex],canvas,video,iframe,audio,embed,object";
  function busyRects() {
    var out = [], els = document.querySelectorAll(BUSY_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest(".neil-nc")) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
      out.push(r);
    }
    return out;
  }
  function rectIsClear(x, y, w, h) {
    if (x < 0 || y < 0 || x + w > innerWidth || y + h > innerHeight) return false;
    var pad = 6, rs = busyRects();
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.left < x + w + pad && r.right > x - pad && r.top < y + h + pad && r.bottom > y - pad) return false;
    }
    return true;
  }

  /* ---------- styles ---------- */
  var css = "" +
    ".neil-nc{position:fixed;z-index:2147483000;pointer-events:none;font:600 14px/1.3 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2b2418;}" +
    ".neil-nc *{box-sizing:border-box;}" +
    ".neil-body{bottom:0;width:clamp(64px,11vw,96px);}" +
    ".neil-body svg{display:block;width:100%;height:auto;}" +
    ".neil-flip{transform-origin:50% 100%;}" +
    ".neil-flip.flip{transform:scaleX(-1);}" +
    ".neil-wig{transform-origin:50% 100%;}" +
    ".neil-wig.walk{animation:neilInch .45s ease-in-out infinite;}" +
    "@keyframes neilInch{0%,100%{transform:scaleY(1) scaleX(1)}50%{transform:scaleY(.9) scaleX(1.08)}}" +
    ".neil-bub{position:fixed;max-width:min(240px,70vw);background:#fffdf5;border:2px solid #2b2418;border-radius:12px;padding:8px 30px 8px 11px;box-shadow:3px 3px 0 rgba(0,0,0,.25);pointer-events:auto;opacity:0;transition:opacity .2s;}" +
    ".neil-bub.on{opacity:1;}" +
    ".neil-bub .x{position:absolute;top:2px;right:3px;width:26px;height:26px;border:0;background:none;font:700 18px/1 system-ui,sans-serif;color:#2b2418;cursor:pointer;border-radius:6px;}" +
    ".neil-bub .x:focus-visible{outline:2px solid #b3261e;}" +
    ".neil-dirt{position:fixed;width:7px;height:7px;border-radius:50%;background:#6b4a2b;pointer-events:none;z-index:2147483000;animation:neilDirt .9s ease-out forwards;}" +
    "@keyframes neilDirt{to{transform:translate(var(--dx),var(--dy));opacity:0}}" +
    ".neil-bottle{position:fixed;width:30px;height:56px;display:block;pointer-events:auto;opacity:0;transition:opacity .6s;filter:drop-shadow(2px 2px 0 rgba(0,0,0,.25));}" +
    ".neil-bottle.on{opacity:1;}" +
    ".neil-bottle svg{width:100%;height:100%;display:block;}" +
    ".neil-bottle:focus-visible{outline:2px solid #b3261e;outline-offset:2px;}" +
    "@media (prefers-reduced-motion: reduce){.neil-wig.walk{animation:none}.neil-dirt{display:none}}";

  var NEIL_SVG = '<svg viewBox="0 0 120 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<rect x="34" y="48" width="52" height="216" rx="26" fill="#e8879a" stroke="#a84a62" stroke-width="3"/>' +
    '<g stroke="#c45f79" stroke-width="2" fill="none"><path d="M37 112 Q60 118 83 112"/><path d="M36 200 Q60 206 84 200"/><path d="M36 216 Q60 222 84 216"/><path d="M36 232 Q60 238 84 232"/></g>' +
    '<rect x="35" y="94" width="50" height="16" fill="#d06c85"/>' +
    '<path d="M36 122 L84 122 L84 192 Q60 198 36 192 Z" fill="#ff7a00" stroke="#a84a00" stroke-width="2"/>' +
    '<rect x="36" y="140" width="48" height="7" fill="#fff59d"/><rect x="36" y="166" width="48" height="7" fill="#fff59d"/>' +
    '<line x1="60" y1="122" x2="60" y2="195" stroke="#a84a00" stroke-width="2"/>' +
    '<circle cx="49" cy="74" r="7" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="71" cy="74" r="7" fill="#fff" stroke="#333" stroke-width="1.5"/>' +
    '<circle cx="46" cy="75" r="3.2" fill="#111"/><circle cx="68" cy="75" r="3.2" fill="#111"/>' +
    '<path d="M48 88 Q58 95 70 88" stroke="#6b2232" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M30 54 Q32 22 60 20 Q88 22 90 54 Z" fill="#ffd600" stroke="#9a7d00" stroke-width="2"/>' +
    '<rect x="58" y="20" width="4" height="34" fill="#e6be00"/>' +
    '<rect x="22" y="51" width="76" height="8" rx="4" fill="#ffd600" stroke="#9a7d00" stroke-width="2"/></svg>';

  var BOTTLE_SVG = '<svg viewBox="0 0 30 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<rect x="13" y="1" width="4" height="9" fill="#cfcfcf" stroke="#555" stroke-width="1"/>' +
    '<rect x="8" y="1" width="8" height="3" rx="1" fill="#cfcfcf" stroke="#555" stroke-width="1"/>' +
    '<rect x="10" y="9" width="10" height="6" rx="1.5" fill="#e9e9e9" stroke="#555" stroke-width="1"/>' +
    '<path d="M5 20 Q5 14 11 14 L19 14 Q25 14 25 20 L25 52 Q25 55 22 55 L8 55 Q5 55 5 52 Z" fill="#fffaf0" stroke="#555" stroke-width="1.2"/>' +
    '<rect x="7" y="25" width="16" height="20" rx="2" fill="#f2c230" stroke="#9a7d00" stroke-width=".8"/>' +
    '<path d="M15 28 Q11.5 33 11.5 35.5 A3.5 3.5 0 0 0 18.5 35.5 Q18.5 33 15 28 Z" fill="#fff" stroke="#9a7d00" stroke-width=".6"/>' +
    '<text x="15" y="43.5" font-family="Arial,sans-serif" font-size="3.4" font-weight="700" text-anchor="middle" fill="#2b2418">LOTION</text></svg>';

  var built = false, body, flip, wig, bub, bubText;
  function build() {
    if (built) return;
    built = true;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    body = document.createElement("div");
    body.setAttribute("aria-hidden", "true");
    body.className = "neil-nc neil-body";
    body.style.visibility = "hidden";
    body.innerHTML = '<div class="neil-flip"><div class="neil-wig">' + NEIL_SVG + "</div></div>";
    flip = body.firstChild; wig = flip.firstChild;
    bub = document.createElement("div");
    bub.className = "neil-nc neil-bub";
    bub.setAttribute("role", "status");
    bub.innerHTML = '<span class="t"></span><button type="button" class="x" aria-label="Send Neil home" title="Send Neil home">&times;</button>';
    bub.style.display = "none";
    bubText = bub.firstChild;
    bub.lastChild.addEventListener("click", dismiss);
    document.body.appendChild(body);
    document.body.appendChild(bub);
  }

  var abort = false;
  function dismiss() {
    abort = true;
    stopped = true;
    mark(DISMISS_COOLDOWN);
    hideBubble();
    goAway(true);
  }

  function place(x, y, ms) {
    // the clip moves with him, so anything pushed below his ground line stays hidden
    body.style.transition = ms ? "transform " + ms + "ms ease-in-out, clip-path " + ms + "ms ease-in-out, opacity 400ms" : "none";
    body.style.transform = "translate(" + x + "px," + y + "px)";
    body.style.clipPath = "inset(-300px -300px " + Math.max(0, y) + "px -300px)";
    return sleep(ms || 0);
  }

  function dirt() {
    if (reduce) return;
    var r = body.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = innerHeight - groundY - 14;
    for (var i = 0; i < 16; i++) {
      var d = document.createElement("div");
      d.className = "neil-dirt";
      d.style.left = cx + (Math.random() * 30 - 15) + "px";
      d.style.top = cy + "px";
      d.style.setProperty("--dx", (Math.random() * 140 - 70) + "px");
      d.style.setProperty("--dy", (-40 - Math.random() * 90) + "px");
      document.body.appendChild(d);
      (function (el) { setTimeout(function () { el.remove(); }, 950); })(d);
    }
  }

  function showBubbleAt() {
    var r = body.getBoundingClientRect();
    bub.style.display = "block";
    var bw = bub.offsetWidth, bh = bub.offsetHeight;
    var onLeft = r.left < innerWidth / 2;
    var left = onLeft ? Math.min(r.left + r.width * 0.55, innerWidth - bw - 8) : Math.max(8, r.right - r.width * 0.55 - bw);
    var top = Math.max(8, r.top - bh + 6);
    bub.style.left = left + "px";
    bub.style.top = top + "px";
    requestAnimationFrame(function () { bub.classList.add("on"); });
  }
  function hideBubble() { if (bub) { bub.classList.remove("on"); bub.style.display = "none"; } }

  async function say(lines) {
    for (var i = 0; i < lines.length; i++) {
      if (abort) return;
      // size and place the bubble for the whole line first, so it never grows off screen while typing
      bub.style.width = "";
      bubText.textContent = lines[i];
      showBubbleAt();
      bub.style.width = bub.offsetWidth + "px";
      if (!reduce) {
        bubText.textContent = "";
        for (var c = 0; c < lines[i].length; c++) { if (abort) return; bubText.textContent += lines[i][c]; await sleep(30); }
      }
      await sleep(1500 + lines[i].length * 25);
    }
  }

  /* Pick the bottom corner Neil can use without covering anything you can tap. */
  /* He comes up from the bottom edge, or, when the bottom of the page is full of controls (a chat bar,
     buttons), from just above them. */
  var groundY = 0;
  function chooseSide() {
    build();
    body.style.left = "0px";
    body.style.visibility = "hidden";
    var w = body.offsetWidth || 90, h = body.offsetHeight || 200;
    var sides = Math.random() < 0.5 ? ["left", "right"] : ["right", "left"];
    var maxGround = Math.max(0, innerHeight * 0.55 - h * 0.75);
    for (var g = 0; g <= maxGround; g += 16) {
      for (var i = 0; i < sides.length; i++) {
        var x = sides[i] === "left" ? 10 : innerWidth - w - 10;
        // about two thirds of Neil shows above the line he pops out of
        if (rectIsClear(x, innerHeight - g - h * 0.75, w, h * 0.75)) {
          groundY = g;
          body.style.bottom = g + "px";
          return { side: sides[i], x: x, w: w, h: h, ground: g };
        }
      }
    }
    return null;
  }

  function findBottleSpot(prefX) {
    var bw = 30, bh = 56;
    var xs = [prefX, 12, innerWidth - bw - 12, innerWidth * 0.25, innerWidth * 0.75 - bw, innerWidth / 2 - bw / 2];
    var grounds = [groundY, 0];
    for (var g = 16; g <= innerHeight * 0.5; g += 16) grounds.push(g);
    for (var k = 0; k < grounds.length; k++) {
      var y = innerHeight - grounds[k] - bh - 6;
      for (var i = 0; i < xs.length; i++) {
        if (xs[i] == null) continue;
        var x = Math.max(6, Math.min(innerWidth - bw - 6, xs[i]));
        if (rectIsClear(x, y, bw, bh)) return { x: x, y: y };
      }
    }
    return null;
  }

  function dropBottle(prefX) {
    if (bottleOut) return false;
    build();
    var spot = findBottleSpot(prefX);
    if (!spot) return false;
    var a = document.createElement("a");
    a.className = "neil-nc neil-bottle";
    a.href = LORE_URL;
    a.target = "_blank";
    a.rel = "noopener";
    var label = "A bottle of Sandwich Lotion Neil the nightcrawler left behind. It's from " + LORE_LABEL + ".";
    a.title = "Neil left this here. Property of the Sandwich Lotion universe. (" + LORE_LABEL + ")";
    a.setAttribute("aria-label", label);
    a.innerHTML = BOTTLE_SVG;
    a.style.left = spot.x + "px";
    a.style.top = spot.y + "px";
    document.body.appendChild(a);
    requestAnimationFrame(function () { a.classList.add("on"); });
    bottleOut = true;
    return true;
  }

  var cur = null;
  async function goAway(fast) {
    if (!cur) return;
    var c = cur; cur = null;
    if (reduce) {
      body.style.transition = "opacity 400ms";
      body.style.opacity = "0";
      await sleep(450);
    } else if (fast || c.ground > 0 || Math.random() < 0.5) {
      dirt();
      await place(c.x, c.h + 10, fast ? 500 : 900);
    } else {
      // turn around and inch off the side of the screen
      // the drawing faces left; flip him when he heads off to the right
      flip.classList.toggle("flip", c.side === "right");
      wig.classList.add("walk");
      var off = c.side === "left" ? -c.w - 20 : innerWidth + 20;
      await place(off, 0, 2000);
      wig.classList.remove("walk");
    }
    body.style.visibility = "hidden";
    body.style.opacity = "1";
    flip.classList.remove("flip");
    busy = false;
  }

  async function visit(forced) {
    if (busy || stopped) return false;
    var spot = chooseSide();
    if (!spot) return false;
    busy = true; abort = false; visits++;
    mark(COOLDOWN);
    cur = spot;
    // Neil faces the middle of the screen; the drawing faces left by default
    flip.classList.toggle("flip", spot.side === "left");
    if (reduce) {
      body.style.transition = "none";
      body.style.opacity = "0";
      body.style.transform = "translate(" + spot.x + "px," + (spot.h * 0.3) + "px)";
      body.style.clipPath = "inset(-300px -300px " + (spot.h * 0.3) + "px -300px)";
      body.style.visibility = "visible";
      await sleep(30);
      body.style.transition = "opacity 400ms";
      body.style.opacity = "1";
      await sleep(450);
    } else {
      await place(spot.x, spot.h + 10, 0);
      body.style.visibility = "visible";
      await sleep(40);
      dirt();
      await place(spot.x, spot.h * 0.3, 900);   // pokes up, about two thirds of him
    }
    if (abort) return true;
    var opener = pick(OPENERS);
    var lines = [opener.join(" ")];
    if (HOST_LINES[host] && Math.random() < 0.5) lines.push(HOST_LINES[host]);
    var leave = forced === "bottle-visit" || Math.random() < BOTTLE_ODDS;
    lines.push(leave ? pick(CLOSERS) + " Oh, and... that's not mine." : pick(CLOSERS));
    await say(lines);
    if (abort) return true;
    hideBubble();
    if (leave) dropBottle(spot.side === "left" ? spot.x + spot.w + 8 : spot.x - 38);
    await goAway(false);
    return true;
  }

  async function chance() {
    if (stopped || visits >= MAX_VISITS) return;
    if (!quietMoment()) { setTimeout(chance, 15000); return; }
    if (allowedNow()) {
      if (!bottleOut && Math.random() < BOTTLE_ONLY_ODDS) {
        if (dropBottle(null)) mark(COOLDOWN);
      } else if (Math.random() < ODDS) {
        await visit(false);
      }
    }
    setTimeout(chance, (180 + Math.random() * 180) * 1000);
  }

  function start() {
    if (param === "now") { setTimeout(function () { visit(true); }, 1500); }
    else if (param === "bottle") { setTimeout(function () { dropBottle(null); }, 1000); }
    else if (param === "visit-bottle") { setTimeout(function () { visit("bottle-visit"); }, 1500); }
    else setTimeout(chance, (25 + Math.random() * 55) * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
