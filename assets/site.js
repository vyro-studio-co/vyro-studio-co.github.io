/* ==========================================================================
   VYRO Studio — page behaviour
   ========================================================================== */

/* --------------------------------------------------------------------------
   Contact details — the only values to edit when the real ones are ready.
   Leave a value as an empty string and the row shows a placeholder instead.
   -------------------------------------------------------------------------- */
const CONTACT = {
  email: "",                 // e.g. "studio@vyro.studio"
  whatsapp: "",              // full international number, digits only, e.g. "201012345678"
  instagram: ""              // handle without the @, e.g. "vyro.studio"
};

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Contact rows ---------------------------------------------------------- */
  document.querySelectorAll("[data-contact]").forEach(function (el) {
    const key = el.getAttribute("data-contact");
    const value = (CONTACT[key] || "").trim();

    if (!value) {
      el.classList.add("is-empty");
      el.setAttribute("aria-disabled", "true");
      return;
    }

    if (key === "email") {
      el.textContent = value;
      el.setAttribute("href", "mailto:" + value);
    } else if (key === "whatsapp") {
      const digits = value.replace(/[^\d]/g, "");
      el.textContent = "+" + digits;
      el.setAttribute("href", "https://wa.me/" + digits);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    } else if (key === "instagram") {
      const handle = value.replace(/^@/, "");
      el.textContent = "@" + handle;
      el.setAttribute("href", "https://instagram.com/" + handle);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    }
  });

  /* Year ------------------------------------------------------------------ */
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Mobile menu ----------------------------------------------------------- */
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("mobile-menu");

  if (toggle && menu) {
    const setMenu = function (open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      menu.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    };

    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });
  }

  /* Display headings: split into words so each one can rise out of a mask - */
  function splitWords(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    let index = 0;
    nodes.forEach(function (node) {
      const text = node.nodeValue;
      if (!text || !text.trim()) return;

      const frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(function (chunk) {
        if (!chunk) return;
        if (/^\s+$/.test(chunk)) {
          frag.appendChild(document.createTextNode(" "));
          return;
        }
        const word = document.createElement("span");
        word.className = "word";
        const inner = document.createElement("i");
        inner.textContent = chunk;
        inner.style.transitionDelay = Math.min(index * 45, 500) + "ms";
        word.appendChild(inner);
        frag.appendChild(word);
        index += 1;
      });
      node.parentNode.replaceChild(frag, node);
    });

    root.classList.add("split");
  }

  if (!reduced) {
    document.querySelectorAll("[data-split]").forEach(splitWords);
  }

  /* Count-up stats -------------------------------------------------------- */
  function countUp(el) {
    const target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    const pad = parseInt(el.getAttribute("data-count-pad") || "0", 10);
    const clock = el.getAttribute("data-count-clock");
    const duration = 700;
    const started = performance.now();

    function frame(now) {
      const p = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = Math.round(target * eased);
      el.textContent = clock
        ? "0:" + String(value).padStart(2, "0")
        : String(value).padStart(pad, "0");
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* Reveal on scroll, once ------------------------------------------------ */
  const revealTargets = document.querySelectorAll(".reveal");
  const countTargets = document.querySelectorAll("[data-count]");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    revealTargets.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + "ms";
      revealObserver.observe(el);
    });

    if (!reduced) {
      const countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              countUp(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      countTargets.forEach(function (el) { countObserver.observe(el); });
    }
  } else {
    revealTargets.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Hero film: play only while the hero is on screen ----------------------- */
  const heroFilm = document.querySelector("[data-hero-film]");

  if (heroFilm) {
    const playHero = function () {
      const attempt = heroFilm.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
    };

    if (!reduced) {
      playHero();
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) playHero();
              else heroFilm.pause();
            });
          },
          { threshold: 0.05 }
        ).observe(heroFilm);
      }
    } else {
      heroFilm.pause();
    }
  }

  /* Depth: a few pixels of drift on the work posters ---------------------- */
  if (!reduced) {
    const parallaxItems = Array.prototype.slice.call(
      document.querySelectorAll(".work-item__media")
    );

    if (parallaxItems.length) {
      let queued = false;

      const update = function () {
        queued = false;
        const vh = window.innerHeight;

        parallaxItems.forEach(function (el) {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -120 || rect.top > vh + 120) return;

          const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
          const clamped = Math.max(-1, Math.min(1, progress));
          el.style.transform = "translate3d(0, " + (clamped * -16).toFixed(2) + "px, 0)";
        });
      };

      const requestUpdate = function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
      };

      window.addEventListener("scroll", requestUpdate, { passive: true });
      window.addEventListener("resize", requestUpdate, { passive: true });
      update();
    }
  }

  /* Video players --------------------------------------------------------- */
  const players = Array.prototype.slice.call(document.querySelectorAll("[data-player]"));

  const state = players.map(function (player) {
    const video = player.querySelector("[data-video]");
    const soundBtn = player.querySelector("[data-sound]");
    const soundLabel = player.querySelector("[data-sound-label]");
    const playBtn = player.querySelector("[data-play]");

    const api = {
      player: player,
      video: video,
      inView: false,
      setMuted: function (muted) {
        video.muted = muted;
        if (soundBtn) soundBtn.setAttribute("aria-pressed", muted ? "false" : "true");
        if (soundLabel) soundLabel.textContent = muted ? "Sound off" : "Sound on";
      },
      play: function () {
        const attempt = video.play();
        if (attempt && typeof attempt.catch === "function") {
          attempt.catch(function () {
            if (playBtn) playBtn.hidden = false;
          });
        }
      },
      pause: function () { video.pause(); }
    };

    api.setMuted(true);

    video.addEventListener("playing", function () {
      if (playBtn) playBtn.hidden = true;
    });

    video.addEventListener("pause", function () {
      if (playBtn && !video.ended) playBtn.hidden = false;
    });

    if (playBtn) {
      playBtn.addEventListener("click", function () { api.play(); });
    }

    if (soundBtn) {
      soundBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        const willUnmute = video.muted;
        // Only one film makes noise at a time.
        state.forEach(function (other) {
          if (other !== api) other.setMuted(true);
        });
        api.setMuted(!willUnmute);
        if (video.paused) api.play();
      });
    }

    // Tapping the picture toggles sound, the way a feed video does.
    video.addEventListener("click", function () {
      const willUnmute = video.muted;
      state.forEach(function (other) {
        if (other !== api) other.setMuted(true);
      });
      api.setMuted(!willUnmute);
      if (video.paused) api.play();
    });

    // A second tap on the video of an unmuted film pauses it.
    video.addEventListener("dblclick", function () {
      if (video.paused) api.play(); else api.pause();
    });

    return api;
  });

  if ("IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          const api = state.find(function (s) { return s.player === entry.target; });
          if (!api) return;
          api.inView = entry.isIntersecting;
          if (entry.isIntersecting) {
            api.play();
          } else {
            api.pause();
            api.setMuted(true);
          }
        });
      },
      { threshold: [0, 0.45, 0.75] }
    );

    state.forEach(function (api) { videoObserver.observe(api.player); });
  }

  // Sound stops when the tab is hidden.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      state.forEach(function (api) { api.pause(); api.setMuted(true); });
      if (heroFilm) heroFilm.pause();
    }
  });
})();
