/* ==========================================================================
   VYRO Studio — page behaviour
   ========================================================================== */

/* --------------------------------------------------------------------------
   Contact details — the only values to edit when the real ones are ready.
   Leave a value as an empty string and the row shows a placeholder instead.
   -------------------------------------------------------------------------- */
const CONTACT = {
  whatsapp: "201064334890",                              // digits only, international
  whatsappDisplay: "+20 106 433 4890",                   // exactly how it appears on the page
  email: "abdallhahmedhemdan@gmail.com",
  message: "Hi VYRO Studio, I would like to talk about a product film. Here is what we are launching: "
};

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Contact: WhatsApp and email ------------------------------------------- */
  document.querySelectorAll("[data-contact]").forEach(function (el) {
    const key = el.getAttribute("data-contact");

    if (key === "email") {
      if (!CONTACT.email) return;
      el.textContent = CONTACT.email;
      el.setAttribute("href", "mailto:" + CONTACT.email);
      return;
    }

    const value = (CONTACT[key] || "").replace(/[^\d]/g, "");
    if (!value) return;

    if (key === "whatsapp") {
      el.textContent = CONTACT.whatsappDisplay || "+" + value;
      const text = CONTACT.message ? "?text=" + encodeURIComponent(CONTACT.message) : "";
      el.setAttribute("href", "https://wa.me/" + value + text);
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

  /* Intro: black screen, lime line, VYRO, tagline. Once per session. -------- */
  const intro = document.querySelector("[data-intro]");

  if (intro) {
    let seen = false;
    try { seen = sessionStorage.getItem("vyro-intro") === "1"; } catch (e) {}

    if (reduced || seen) {
      intro.remove();
    } else {
      try { sessionStorage.setItem("vyro-intro", "1"); } catch (e) {}
      document.body.classList.add("intro-lock");

      let finished = false;
      const finish = function () {
        if (finished) return;
        finished = true;
        intro.classList.add("is-done");
        document.body.classList.remove("intro-lock");
        window.setTimeout(function () {
          if (intro.parentNode) intro.parentNode.removeChild(intro);
        }, 800);
      };

      const timer = window.setTimeout(finish, 2500);
      const skip = intro.querySelector("[data-intro-skip]");
      if (skip) {
        skip.addEventListener("click", function () {
          window.clearTimeout(timer);
          finish();
        });
      }
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          window.clearTimeout(timer);
          finish();
        }
      });
    }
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

  /* Depth: a few pixels of drift on the work posters and the wide banner --- */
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

  /* Cinematic section seams: the hairline draws and the light passes once --- */
  if ("IntersectionObserver" in window) {
    const cineObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            cineObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".section").forEach(function (s) { cineObserver.observe(s); });
  } else {
    document.querySelectorAll(".section").forEach(function (s) { s.classList.add("is-in"); });
  }

  /* Soft cursor light and pointer-driven depth, desktop pointers only ------ */
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (finePointer && !reduced) {
    const dot = document.querySelector("[data-cursor]");

    if (dot) {
      let cx = window.innerWidth / 2;
      let cy = window.innerHeight / 2;
      let tx = cx;
      let ty = cy;
      let running = false;

      const step = function () {
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        dot.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
        if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
          requestAnimationFrame(step);
        } else {
          running = false;
        }
      };

      window.addEventListener("pointermove", function (event) {
        tx = event.clientX;
        ty = event.clientY;
        dot.classList.add("is-on");
        if (!running) {
          running = true;
          requestAnimationFrame(step);
        }
      }, { passive: true });
    }

    // Depth: the poster tilts a couple of degrees toward the pointer.
    document.querySelectorAll(".work-item").forEach(function (item) {
      const player = item.querySelector(".player");
      if (!player) return;

      item.addEventListener("pointermove", function (event) {
        const rect = player.getBoundingClientRect();
        const rx = ((event.clientY - rect.top) / rect.height - 0.5) * -4;
        const ry = ((event.clientX - rect.left) / rect.width - 0.5) * 4;
        player.style.transform =
          "perspective(1000px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      });

      item.addEventListener("pointerleave", function () {
        player.style.transform = "";
      });
    });
  }

  /* Hero depth: artwork, light streaks and the ghost wordmark move apart
     with the pointer, a few pixels of parallax, nothing more. */
  const heroArt = document.querySelector("[data-hero-art]");
  const heroStreaks = document.querySelector("[data-streaks]");
  const heroGhost = document.querySelector(".hero__ghost");

  if (!reduced && heroArt) {
    let hx = 0, hy = 0, tx = 0, ty = 0, raf = null;

    const applyHero = function () {
      raf = null;
      hx += (tx - hx) * 0.09;
      hy += (ty - hy) * 0.09;
      heroArt.style.transform =
        "perspective(1400px) translate3d(" + (hx * -16).toFixed(2) + "px," + (hy * -11).toFixed(2) + "px,0) " +
        "rotateX(" + (hy * 0.9).toFixed(2) + "deg) rotateY(" + (hx * -1.2).toFixed(2) + "deg)";
      if (heroStreaks) {
        heroStreaks.style.transform =
          "translate3d(" + (hx * -34).toFixed(2) + "px," + (hy * -22).toFixed(2) + "px,0)";
      }
      if (heroGhost) {
        heroGhost.style.transform =
          "translate3d(calc(-50% + " + (hx * 12).toFixed(2) + "px), calc(-50% + " + (hy * 9).toFixed(2) + "px), 0)";
      }
      if (Math.abs(tx - hx) > 0.002 || Math.abs(ty - hy) > 0.002) raf = requestAnimationFrame(applyHero);
    };

    // Mouse and trackpad only; a finger dragging the page must not move it.
    window.addEventListener("pointermove", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      tx = (event.clientX / window.innerWidth - 0.5) * 2;
      ty = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(applyHero);
    }, { passive: true });
  }

  /* Project overlay: open a film full size --------------------------------- */
  const project = document.querySelector("[data-project]");
  const projectVideo = document.querySelector("[data-project-video]");

  if (project && projectVideo && typeof project.showModal === "function") {
    const openers = document.querySelectorAll("[data-project-open]");

    openers.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();

        const item = button.closest(".work-item");
        if (!item) return;

        const source = item.querySelector("[data-video]");
        const sourceUrl = source ? source.getAttribute("src") : "";
        if (!sourceUrl) return;

        const title = item.querySelector(".card__brand");
        const cat = item.querySelector(".card__category");
        const proof = item.querySelector(".card__proof");
        const status = item.querySelector(".card__status");

        // Reset the previous resource before selecting the next film.
        projectVideo.pause();
        projectVideo.removeAttribute("src");
        projectVideo.load();
        projectVideo.src = sourceUrl;
        const posterUrl = source.getAttribute("poster");
        if (posterUrl) projectVideo.poster = posterUrl;
        else projectVideo.removeAttribute("poster");
        projectVideo.load();
        project.querySelector("[data-project-title]").textContent = title ? title.textContent : "";
        project.querySelector("[data-project-cat]").textContent = cat ? cat.textContent : "";
        project.querySelector("[data-project-proof]").textContent = proof ? proof.textContent : "";
        project.querySelector("[data-project-status]").textContent = status ? status.textContent : "";

        project.showModal();
        const attempt = projectVideo.play();
        if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
      });
    });

    const close = function () {
      projectVideo.pause();
      projectVideo.removeAttribute("src");
      projectVideo.removeAttribute("poster");
      projectVideo.load();
      project.close();
    };

    project.querySelector("[data-project-close]").addEventListener("click", close);
    project.addEventListener("click", function (event) {
      if (event.target === project) close();
    });
    project.addEventListener("cancel", function (event) {
      event.preventDefault();
      close();
    });
  }

  // Sound stops when the tab is hidden.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      state.forEach(function (api) { api.pause(); api.setMuted(true); });
      if (heroFilm) heroFilm.pause();
    }
  });
})();
