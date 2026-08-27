(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

  /* ---------------------------------------------------------------------
     Theme (light / dark) with persistence
  --------------------------------------------------------------------- */
  function initTheme() {
    const toggle = document.querySelector("[data-theme-toggle]");
    if (!toggle) return;

    toggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      window.localStorage.setItem("pm-theme", next);
      toggle.setAttribute("aria-pressed", String(next === "dark"));
    });

    toggle.setAttribute("aria-pressed", String(root.getAttribute("data-theme") === "dark"));
  }

  /* ---------------------------------------------------------------------
     Footer year
  --------------------------------------------------------------------- */
  function initYear() {
    const el = document.getElementById("year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------------------------------------------------------------------
     Scroll progress bar
  --------------------------------------------------------------------- */
  function initScrollProgress() {
    const bar = document.querySelector(".scroll-progress span");
    if (!bar) return;

    let ticking = false;
    const update = () => {
      const scrollTop = window.scrollY;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = height > 0 ? Math.min(1, Math.max(0, scrollTop / height)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update);
    update();
  }

  /* ---------------------------------------------------------------------
     Scroll reveal with gentle stagger
  --------------------------------------------------------------------- */
  function initReveal() {
    const items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const groups = new Map();
    items.forEach((item) => {
      const parent = item.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(item);
    });
    groups.forEach((siblings) => {
      siblings.forEach((item, index) => {
        item.style.transitionDelay = `${Math.min(index, 6) * 70}ms`;
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    items.forEach((item) => observer.observe(item));
  }

  /* ---------------------------------------------------------------------
     Nav scrollspy
  --------------------------------------------------------------------- */
  function initScrollSpy() {
    const links = document.querySelectorAll("[data-nav-link]");
    if (!links.length) return;

    const sections = Array.from(links)
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    if (!sections.length) return;

    const setActive = (id) => {
      links.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${id}`;
        if (isActive) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };

    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
  }

  /* ---------------------------------------------------------------------
     Animated stat counters
  --------------------------------------------------------------------- */
  function initCounters() {
    const counters = document.querySelectorAll("[data-count]");
    if (!counters.length) return;

    const animate = (el) => {
      const target = parseInt(el.getAttribute("data-count"), 10) || 0;
      const suffix = el.getAttribute("data-suffix") || "";

      if (prefersReducedMotion) {
        el.textContent = target + suffix;
        return;
      }

      const duration = 1100;
      const start = performance.now();

      const step = (now) => {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (progress < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(animate);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animate(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => observer.observe(el));
  }

  /* ---------------------------------------------------------------------
     3D tilt on cards
  --------------------------------------------------------------------- */
  function initTilt() {
    if (prefersReducedMotion || isCoarsePointer) return;
    const items = document.querySelectorAll("[data-tilt]");
    if (!items.length) return;

    items.forEach((item) => {
      let frame = null;

      const onMove = (event) => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          const rect = item.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          const max = 6;
          item.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(0)`;
          frame = null;
        });
      };

      const reset = () => {
        item.style.transform = "";
      };

      item.addEventListener("mousemove", onMove);
      item.addEventListener("mouseleave", reset);
      item.addEventListener("blur", reset);
    });
  }

  /* ---------------------------------------------------------------------
     Magnetic hover for select links (kept subtle, no conflicting CSS hover-transform)
  --------------------------------------------------------------------- */
  function initMagnetic() {
    if (prefersReducedMotion || isCoarsePointer) return;
    const items = document.querySelectorAll(".contact-links a, .brand");
    if (!items.length) return;

    items.forEach((item) => {
      const strength = 0.28;

      const onMove = (event) => {
        const rect = item.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        item.style.transform = `translate(${(x * strength).toFixed(1)}px, ${(y * strength).toFixed(1)}px)`;
      };

      const reset = () => {
        item.style.transform = "";
      };

      item.addEventListener("mousemove", onMove);
      item.addEventListener("mouseleave", reset);
    });
  }

  /* ---------------------------------------------------------------------
     Ambient cursor glow
  --------------------------------------------------------------------- */
  function initCursorGlow() {
    if (prefersReducedMotion || isCoarsePointer) return;

    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let active = false;

    const loop = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      glow.style.transform = `translate(${currentX}px, ${currentY}px)`;
      window.requestAnimationFrame(loop);
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        targetX = event.clientX;
        targetY = event.clientY;
        if (!active) {
          active = true;
          glow.classList.add("is-active");
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => glow.classList.remove("is-active"));

    window.requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------------
     Project "notes" expand/collapse
  --------------------------------------------------------------------- */
  function initProjectToggles() {
    const toggles = document.querySelectorAll(".project-toggle");
    toggles.forEach((button) => {
      const target = document.getElementById(button.getAttribute("aria-controls"));
      if (!target) return;

      button.addEventListener("click", () => {
        const expanded = button.getAttribute("aria-expanded") === "true";
        button.setAttribute("aria-expanded", String(!expanded));
        target.hidden = expanded;
      });
    });
  }

  /* ---------------------------------------------------------------------
     Skill tabs
  --------------------------------------------------------------------- */
  function initSkillTabs() {
    const tabs = document.querySelectorAll("[data-skill-tab]");
    if (!tabs.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-skill-tab");

        tabs.forEach((t) => {
          const selected = t === tab;
          t.setAttribute("aria-selected", String(selected));
          t.tabIndex = selected ? 0 : -1;
        });

        document.querySelectorAll("[data-skill-panel]").forEach((panel) => {
          panel.hidden = panel.getAttribute("data-skill-panel") !== key;
        });

        tab.focus();
      });

      tab.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const list = Array.from(tabs);
        const currentIndex = list.indexOf(tab);
        const nextIndex =
          event.key === "ArrowRight"
            ? (currentIndex + 1) % list.length
            : (currentIndex - 1 + list.length) % list.length;
        list[nextIndex].click();
      });
    });
  }

  /* ---------------------------------------------------------------------
     Credential / certificate filtering by group
  --------------------------------------------------------------------- */
  function initCredentialTabs() {
    const tabs = document.querySelectorAll("[data-credential-tab]");
    const grid = document.querySelector(".certificate-grid");
    if (!tabs.length || !grid) return;

    const applyFilter = (key) => {
      let current = null;
      Array.from(grid.children).forEach((child) => {
        if (child.hasAttribute("data-credential-group")) {
          current = child.getAttribute("data-credential-group");
        }
        child.hidden = key !== "all" && current !== key;
      });
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
        applyFilter(tab.getAttribute("data-credential-tab"));
      });
    });
  }

  /* ---------------------------------------------------------------------
     Certificate preview dialog
  --------------------------------------------------------------------- */
  function initCertificateDialog() {
    const dialog = document.getElementById("certificate-dialog");
    if (!dialog) return;

    const titleEl = document.getElementById("certificate-dialog-title");
    const imageEl = document.getElementById("certificate-dialog-image");
    const pdfEl = document.getElementById("certificate-dialog-pdf");
    const badgeEl = document.getElementById("certificate-dialog-badge");
    const closeEl = document.getElementById("certificate-dialog-close");

    document.querySelectorAll("[data-certificate-open]").forEach((button) => {
      button.addEventListener("click", () => {
        const title = button.getAttribute("data-certificate-title") || "";
        const image = button.getAttribute("data-certificate-image") || "";
        const pdf = button.getAttribute("data-certificate-pdf") || "";
        const badge = button.getAttribute("data-certificate-badge") || "";

        titleEl.textContent = title;
        imageEl.src = image;
        imageEl.alt = `${title} certificate for Paaras Mishra`;

        if (pdf && pdfEl) {
          pdfEl.href = pdf;
          pdfEl.hidden = false;
          pdfEl.style.display = "inline-flex";
        } else if (pdfEl) {
          pdfEl.hidden = true;
          pdfEl.style.display = "none";
        }

        if (badge && badgeEl) {
          badgeEl.href = badge;
          badgeEl.hidden = false;
          badgeEl.style.display = "inline-flex";
        } else if (badgeEl) {
          badgeEl.hidden = true;
          badgeEl.style.display = "none";
        }

        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      });
    });

    const close = () => {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    };

    closeEl && closeEl.addEventListener("click", close);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
  }

  /* ---------------------------------------------------------------------
     Boot
  --------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initYear();
    initScrollProgress();
    initReveal();
    initScrollSpy();
    initCounters();
    initTilt();
    initMagnetic();
    initCursorGlow();
    initProjectToggles();
    initSkillTabs();
    initCredentialTabs();
    initCertificateDialog();
  });
})();
