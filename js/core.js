/**
 * novark v2 — Shared UI, AM/PM Theme Switch, Lenis/GSAP Bootstrap,
 * Duo Full-Screen Menu, WhatsApp Enquiry Drawer, Page Transitions & Motion Switch.
 */
import { NOVARK_CONFIG, PROJECTS } from "./data.js";

export const state = {
  vw: window.innerWidth,
  vh: window.innerHeight,
  isTouch: document.documentElement.classList.contains("touch"),
  motionOff: document.documentElement.classList.contains("motion-off"),
  lenis: null,
  lastScrollY: window.scrollY || 0,
  fromTransition: false,
};

export function setBackgroundInert(inert) {
  document.querySelectorAll("header.nav, main#main, footer#footer, .mobile-wa-bar").forEach((el) => {
    if (inert) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  });
  if (inert) {
    document.getElementById("cursor")?.classList.remove("is-active", "has-label");
  }
}

export function trapFocusIn(container, onEscape) {
  const getFocusable = () =>
    Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hidden && el.offsetParent !== null);

  const handler = (e) => {
    if (container.hidden) return;
    if (e.key === "Escape" && onEscape) {
      e.preventDefault();
      onEscape();
      return;
    }
    if (e.key !== "Tab") return;
    const focusables = getFocusable();
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  document.addEventListener("keydown", handler);
  return () => document.removeEventListener("keydown", handler);
}

export function initViewportCache(onResize) {
  let lastW = state.vw;
  let lastH = state.vh;
  window.addEventListener(
    "resize",
    () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      if (state.isTouch && nw === lastW && Math.abs(nh - lastH) < 160) return;
      lastW = nw;
      lastH = nh;
      state.vw = nw;
      state.vh = nh;
      if (typeof onResize === "function") onResize(nw, nh);
    },
    { passive: true }
  );
}

export function initSmoothScroll() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  if (!state.motionOff && window.Lenis) {
    const lenis = new window.Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });
    state.lenis = lenis;
    if (ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
    if (gsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }
  return state.lenis;
}

export function initThemeToggle() {
  const btns = document.querySelectorAll("[data-theme-toggle]");
  const renderState = () => {
    const isPm = document.documentElement.classList.contains("theme-pm");
    btns.forEach((b) => {
      b.setAttribute("aria-pressed", String(isPm));
      const am = b.querySelector("[data-theme-am]");
      const pm = b.querySelector("[data-theme-pm]");
      if (am) am.classList.toggle("active", !isPm);
      if (pm) pm.classList.toggle("active", isPm);
    });
  };
  renderState();

  btns.forEach((b) => {
    b.addEventListener("click", () => {
      const nextPm = !document.documentElement.classList.contains("theme-pm");
      document.documentElement.classList.toggle("theme-pm", nextPm);
      localStorage.setItem("novark_theme", nextPm ? "pm" : "am");
      renderState();
    });
  });
}

export function initNav() {
  const nav = document.querySelector(".nav");
  const navInner = document.querySelector(".nav__inner");
  if (!nav) return;

  if (navInner && window.gsap && !state.motionOff) {
    window.gsap.from(navInner, {
      y: -14,
      opacity: 0,
      duration: 0.7,
      ease: "expo.out",
      clearProps: "transform,opacity",
    });
  }

  const updateNav = (y) => {
    nav.classList.toggle("is-solid", y > 60);
    const drawerOpen = document.body.classList.contains("is-overlay-open");
    if (!drawerOpen && y > 160 && y > state.lastScrollY + 4) {
      nav.classList.add("is-hidden");
    } else if (y < state.lastScrollY - 4 || y <= 160) {
      nav.classList.remove("is-hidden");
    }
    state.lastScrollY = y;
  };

  const syncNav = () => updateNav(window.scrollY || window.pageYOffset || 0);
  if (state.lenis) {
    state.lenis.on("scroll", ({ scroll }) => updateNav(scroll));
  }
  window.addEventListener("scroll", syncNav, { passive: true });
  syncNav();
  requestAnimationFrame(syncNav);
  window.addEventListener("DOMContentLoaded", syncNav);
  window.addEventListener("load", syncNav);
  window.addEventListener("pageshow", syncNav);
  setTimeout(syncNav, 80);

  // Duo Full-Screen Menu Overlay
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const menuDrawer = document.getElementById("mobile-drawer");
  const menuClose = document.querySelector("[data-menu-close]");
  if (menuBtn && menuDrawer) {
    let lastTrigger = null;
    const openMenu = () => {
      lastTrigger = document.activeElement;
      menuDrawer.hidden = false;
      document.body.classList.add("is-overlay-open");
      setBackgroundInert(true);
      menuBtn.setAttribute("aria-expanded", "true");
      if (state.lenis) state.lenis.stop();
      const firstLink = menuDrawer.querySelector("a, button");
      if (firstLink) firstLink.focus();
    };
    const closeMenu = () => {
      menuDrawer.hidden = true;
      document.body.classList.remove("is-overlay-open");
      setBackgroundInert(false);
      menuBtn.setAttribute("aria-expanded", "false");
      if (state.lenis) state.lenis.start();
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    };
    menuBtn.addEventListener("click", () => (menuDrawer.hidden ? openMenu() : closeMenu()));
    if (menuClose) menuClose.addEventListener("click", closeMenu);
    menuDrawer.querySelectorAll("a, [data-open-enquiry]").forEach((el) => {
      el.addEventListener("click", () => {
        if (!menuDrawer.hidden) closeMenu();
      });
    });
    trapFocusIn(menuDrawer, closeMenu);
  }
}

export function initEnquiryDrawer() {
  const drawer = document.getElementById("project-drawer");
  if (!drawer) return;

  const form = drawer.querySelector("#enquiry-form");
  const closeBtns = drawer.querySelectorAll("[data-close-enquiry]");
  const dateInput = drawer.querySelector("#enq-date");
  const serviceChips = drawer.querySelectorAll("[data-service-chip]");
  const serviceHidden = drawer.querySelector("#enq-service");
  const copyBtn = drawer.querySelector("[data-copy-wa]");
  const statusEl = drawer.querySelector("#enq-status");
  let lastTrigger = null;

  if (dateInput) {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const dd = String(tomorrow.getDate()).padStart(2, "0");
    dateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  const selectService = (val) => {
    if (!val) return;
    if (serviceHidden) serviceHidden.value = val;
    serviceChips.forEach((chip) => {
      const active = chip.dataset.serviceChip === val;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
  };

  serviceChips.forEach((chip) => {
    chip.addEventListener("click", () => selectService(chip.dataset.serviceChip));
  });

  const openDrawer = (preselectedService, triggerEl) => {
    const insideMobile = triggerEl && triggerEl.closest("#mobile-drawer");
    const insideModal = triggerEl && triggerEl.closest("#work-modal");
    lastTrigger = insideMobile
      ? document.querySelector("[data-menu-toggle]")
      : insideModal
        ? (document.querySelector("[data-view-btn].is-active") || document.querySelector(".nav__cta") || document.querySelector("[data-menu-toggle]"))
        : (triggerEl || document.activeElement);
    if (preselectedService) selectService(preselectedService);
    drawer.hidden = false;
    document.body.classList.add("is-overlay-open");
    setBackgroundInert(true);
    if (state.lenis) state.lenis.stop();
    if (statusEl) statusEl.textContent = "";
    const firstInput = drawer.querySelector("input:not([type=hidden]), button.chip");
    requestAnimationFrame(() => {
      if (firstInput) firstInput.focus();
    });
  };

  const closeDrawer = () => {
    drawer.hidden = true;
    document.body.classList.remove("is-overlay-open");
    setBackgroundInert(false);
    if (state.lenis) state.lenis.start();
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  };

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-enquiry]");
    if (!trigger) return;
    e.preventDefault();
    openDrawer(trigger.dataset.service || "", trigger);
  });

  closeBtns.forEach((btn) => btn.addEventListener("click", closeDrawer));
  trapFocusIn(drawer, closeDrawer);

  const buildMessage = () => {
    const service = (serviceHidden?.value || "Website").trim();
    const name = (drawer.querySelector("#enq-name")?.value || "").trim();
    const biz = (drawer.querySelector("#enq-biz")?.value || "").trim();
    const dateVal = (dateInput?.value || "").trim();
    const notes = (drawer.querySelector("#enq-notes")?.value || "").trim();
    return [
      `Hi novark, I'd like to discuss a ${service} project.`,
      name ? `Name: ${name}` : null,
      biz ? `Business: ${biz}` : null,
      dateVal ? `Target launch / call date: ${dateVal}` : null,
      notes ? `Brief: ${notes}` : null,
    ].filter(Boolean).join("\n");
  };

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const url = `https://wa.me/${NOVARK_CONFIG.whatsappDigits}?text=${encodeURIComponent(buildMessage())}`;
      window.open(url, "_blank", "noopener,noreferrer");
      if (statusEl) statusEl.textContent = "Opening WhatsApp with your project brief...";
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildMessage());
        if (statusEl) statusEl.textContent = `Brief copied. Message us on ${NOVARK_CONFIG.whatsappDisplay}.`;
      } catch {
        if (statusEl) statusEl.textContent = `WhatsApp: ${NOVARK_CONFIG.whatsappDisplay}`;
      }
    });
  }
}

export function initPageTransitions() {
  const wipe = document.getElementById("page-wipe");
  if (!wipe) return;

  const fromTransition = sessionStorage.getItem("novark_wipe") === "1";
  state.fromTransition = fromTransition;
  if (fromTransition) {
    sessionStorage.removeItem("novark_wipe");
    if (window.gsap && !state.motionOff) {
      window.gsap.set(wipe, { yPercent: 0, display: "grid" });
      window.gsap.to(wipe, {
        yPercent: -100,
        duration: 0.55,
        ease: "expo.out",
        onComplete: () => { wipe.style.display = "none"; },
      });
    } else {
      wipe.style.display = "none";
    }
  } else {
    wipe.style.display = "none";
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    if (link.target === "_blank") return;

    const targetPath = href.split("#")[0];
    const currentFile = (location.pathname.split("/").pop() || "index.html");
    if (!targetPath || targetPath === currentFile) return;

    e.preventDefault();
    sessionStorage.setItem("novark_wipe", "1");

    if (window.gsap && !state.motionOff) {
      wipe.style.display = "grid";
      window.gsap.fromTo(
        wipe,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.42, ease: "expo.inOut", onComplete: () => { window.location.href = href; } }
      );
    } else {
      window.location.href = href;
    }
  });
}

export function initCursorAndMagnetics() {
  if (state.isTouch || state.motionOff) return;
  const gsap = window.gsap;

  const cursor = document.getElementById("cursor");
  if (cursor && gsap) {
    const labelEl = cursor.querySelector(".cursor__label");
    let visible = false, tx = -100, ty = -100, cx = -100, cy = -100;

    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true; cx = tx; cy = ty;
        cursor.classList.add("is-visible");
      }
      const hoverTarget = e.target.closest("[data-cursor], a, button");
      if (hoverTarget) {
        const txt = hoverTarget.getAttribute("data-cursor") || "";
        cursor.classList.add("is-active");
        cursor.classList.toggle("has-label", Boolean(txt));
        if (labelEl && labelEl.textContent !== txt) labelEl.textContent = txt;
      } else {
        cursor.classList.remove("is-active", "has-label");
        if (labelEl && labelEl.textContent !== "") labelEl.textContent = "";
      }
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
      visible = false;
      cursor.classList.remove("is-visible");
    });

    gsap.ticker.add(() => {
      if (!visible) return;
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    });
  }

  document.querySelectorAll(".btn-magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = btn.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * 18;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * 14;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
  });
}

export function initMotionSwitch() {
  const toggles = document.querySelectorAll("[data-motion-toggle]");
  const updateUI = () => {
    const off = document.documentElement.classList.contains("motion-off");
    state.motionOff = off;
    toggles.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(!off));
      const valEl = btn.querySelector("[data-motion-value]");
      if (valEl) valEl.textContent = off ? "Off" : "On";
    });
  };
  updateUI();

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextOff = !document.documentElement.classList.contains("motion-off");
      localStorage.setItem("novark_motion", nextOff ? "off" : "on");
      document.documentElement.classList.toggle("motion-off", nextOff);
      updateUI();
      window.location.reload();
    });
  });
}

export function initCopyChips() {
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copyText || "";
      const pill = btn.querySelector(".copy-pill");
      try {
        await navigator.clipboard.writeText(text);
        if (pill) {
          pill.textContent = "Copied ✓";
          pill.classList.add("is-copied");
          setTimeout(() => {
            pill.textContent = "Copy";
            pill.classList.remove("is-copied");
          }, 2000);
        }
      } catch {
        if (pill) pill.textContent = text;
      }
    });
  });
}

export function initTextRollLinks() {
  if (state.motionOff || state.isTouch) return;
  document.querySelectorAll(".btn-link").forEach((el) => {
    if (el.querySelector(".roll") || el.children.length > 0) return;
    const label = el.textContent.trim();
    if (!label) return;
    el.innerHTML = `<span class="roll"><span class="roll__a">${label}</span><span class="roll__b" aria-hidden="true">${label}</span></span>`;
  });
}

export function initSiteViewer() {
  if (!PROJECTS.length) return;
  let modal = document.getElementById("site-viewer");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "site-viewer";
    modal.className = "modal viewer";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "viewer-title");
    modal.hidden = true;
    modal.innerHTML = `
      <div class="drawer__backdrop" data-close-viewer></div>
      <div class="modal__panel viewer__panel" data-lenis-prevent>
        <div class="viewer__bar">
          <div>
            <span id="viewer-kicker" class="t-kicker"></span>
            <h2 id="viewer-title" class="t-display viewer__title"></h2>
          </div>
          <div class="viewer__controls">
            <div class="chip-row" role="group" aria-label="Device preview mode">
              <button type="button" class="chip" data-viewer-mode="pc" aria-pressed="true">PC</button>
              <button type="button" class="chip" data-viewer-mode="mobile" aria-pressed="false">Mobile</button>
              <button type="button" class="chip" data-viewer-mode="both" aria-pressed="false">Both</button>
            </div>
            <button type="button" id="viewer-source-btn" class="chip" data-viewer-source hidden>Full Scroll</button>
            <button type="button" class="drawer__close" data-close-viewer aria-label="Close device viewer">&times;</button>
          </div>
        </div>
        <p id="viewer-outcome" class="viewer__outcome"></p>
        <div id="viewer-stage" class="viewer__stage"></div>
        <div class="viewer__foot">
          <div class="viewer__nav">
            <button type="button" class="chip" data-viewer-step="-1" aria-label="Previous project">&larr; Prev</button>
            <button type="button" class="chip" data-viewer-step="1" aria-label="Next project">Next &rarr;</button>
          </div>
          <div class="viewer__actions">
            <a id="viewer-live-link" class="btn btn--primary" href="#" target="_blank" rel="noopener">Visit live site &nearr;</a>
            <button id="viewer-enq-btn" type="button" class="btn btn--ghost" data-open-enquiry data-close-viewer>Build something like this</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  const stageEl = modal.querySelector("#viewer-stage");
  const sourceBtn = modal.querySelector("#viewer-source-btn");
  const modeBtns = modal.querySelectorAll("[data-viewer-mode]");
  const liveLink = modal.querySelector("#viewer-live-link");
  const enqBtn = modal.querySelector("#viewer-enq-btn");

  let currentIdx = 0;
  let deviceMode = state.vw <= 720 ? "mobile" : "pc";
  let liveMode = true;
  let lastTrigger = null;

  const syncScale = () => {
    const pcVp = stageEl.querySelector(".device-pc__viewport");
    if (pcVp) {
      const s = Math.min(1, (pcVp.clientWidth || 720) / 1440);
      pcVp.style.setProperty("--pc-scale", s.toFixed(4));
    }
    const phVp = stageEl.querySelector(".device-phone__viewport");
    if (phVp) {
      const s = Math.min(1, (phVp.clientWidth || 280) / 390);
      phVp.style.setProperty("--ph-scale", s.toFixed(4));
    }
  };

  const renderStage = () => {
    const p = PROJECTS[currentIdx];
    if (!p) return;
    modal.querySelector("#viewer-kicker").textContent = `${p.num} · ${p.categoryLabel} · ${p.year}`;
    modal.querySelector("#viewer-title").textContent = p.client;
    modal.querySelector("#viewer-outcome").textContent = p.outcome;

    if (p.liveUrl) {
      liveLink.hidden = false;
      liveLink.href = p.liveUrl;
    } else {
      liveLink.hidden = true;
    }
    if (enqBtn) enqBtn.dataset.service = p.categoryLabel;

    const canLive = Boolean(p.embeddable && p.liveUrl && deviceMode !== "both");
    sourceBtn.hidden = !canLive;
    if (canLive) {
      sourceBtn.textContent = liveMode ? "Switch to Full Scroll" : "Switch to Live Site";
      sourceBtn.classList.toggle("is-active", liveMode);
      sourceBtn.setAttribute("aria-pressed", String(liveMode));
    }

    modeBtns.forEach((b) => {
      const active = b.dataset.viewerMode === deviceMode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    const useLive = canLive && liveMode;
    const hostLabel = p.liveUrl ? p.liveUrl.replace(/^https?:\/\//, "") : "prototype://novark.studio";
    const pcDeskSrc = p.fullDesktopImg || p.desktopImg;
    const phMobSrc = p.fullMobileImg || p.mobileImg;

    const pcHTML = `
      <div class="device-pc">
        <div class="device-pc__chrome">
          <div class="device-pc__dots" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="device-pc__url">${hostLabel}</div>
          <span class="device-pc__tag">${useLive ? "LIVE INTERACTIVE" : "FULL PAGE"}</span>
        </div>
        <div class="device-pc__viewport">
          ${useLive
            ? `<iframe class="device-iframe device-iframe--pc" src="${p.liveUrl}" title="${p.client} live desktop site" loading="eager"></iframe>`
            : `<div class="device-scroll" data-lenis-prevent><img src="${pcDeskSrc}" alt="${p.client} full desktop page" loading="lazy" /><span class="device-scroll__hint">Scroll inside PC &darr;</span></div>`
          }
        </div>
      </div>`;

    const phoneHTML = `
      <div class="device-phone">
        <div class="device-phone__notch" aria-hidden="true"></div>
        <div class="device-phone__viewport">
          ${useLive
            ? `<iframe class="device-iframe device-iframe--phone" src="${p.liveUrl}" title="${p.client} live mobile site" loading="eager"></iframe>`
            : `<div class="device-scroll" data-lenis-prevent><img src="${phMobSrc}" alt="${p.client} full mobile page" loading="lazy" /><span class="device-scroll__hint">Scroll inside phone &darr;</span></div>`
          }
        </div>
        <div class="device-phone__home" aria-hidden="true"></div>
      </div>`;

    stageEl.className = `viewer__stage is-${deviceMode}`;
    if (deviceMode === "pc") stageEl.innerHTML = pcHTML;
    else if (deviceMode === "mobile") stageEl.innerHTML = phoneHTML;
    else stageEl.innerHTML = pcHTML + phoneHTML;

    stageEl.querySelectorAll(".device-scroll").forEach((box) => {
      box.addEventListener("scroll", () => {
        const hint = box.querySelector(".device-scroll__hint");
        if (hint && box.scrollTop > 18) hint.classList.add("is-hidden");
      }, { passive: true });
    });

    requestAnimationFrame(syncScale);
  };

  const openViewer = (projId, trigger, preferredMode) => {
    const idx = PROJECTS.findIndex((item) => item.id === projId);
    if (idx < 0) return;
    currentIdx = idx;
    const p = PROJECTS[idx];
    lastTrigger = trigger || document.activeElement;
    deviceMode = preferredMode || (state.vw <= 720 ? "mobile" : "pc");
    liveMode = Boolean(p.embeddable);

    modal.hidden = false;
    document.body.classList.add("is-overlay-open");
    setBackgroundInert(true);
    if (state.lenis) state.lenis.stop();
    renderStage();
    modal.querySelector("[data-close-viewer]")?.focus();
  };

  const closeViewer = () => {
    modal.hidden = true;
    stageEl.innerHTML = "";
    document.body.classList.remove("is-overlay-open");
    setBackgroundInert(false);
    if (state.lenis) state.lenis.start();
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-inspect]");
    if (!btn) return;
    openViewer(btn.dataset.inspect, btn, btn.dataset.inspectMode);
  });

  modeBtns.forEach((b) => {
    b.addEventListener("click", () => {
      deviceMode = b.dataset.viewerMode;
      renderStage();
    });
  });

  sourceBtn.addEventListener("click", () => {
    liveMode = !liveMode;
    renderStage();
  });

  modal.querySelectorAll("[data-viewer-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = Number(btn.dataset.viewerStep || 1);
      currentIdx = (currentIdx + step + PROJECTS.length) % PROJECTS.length;
      liveMode = Boolean(PROJECTS[currentIdx]?.embeddable);
      renderStage();
    });
  });

  window.addEventListener("resize", () => {
    if (!modal.hidden) requestAnimationFrame(syncScale);
  }, { passive: true });

  modal.querySelectorAll("[data-close-viewer]").forEach((b) => b.addEventListener("click", closeViewer));
  trapFocusIn(modal, closeViewer);
}

export function initFooterMotion() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const footerScene = document.querySelector(".footer-scene");

  if (gsap && ScrollTrigger && footerScene && !state.motionOff) {
    const bgPlane = footerScene.querySelector(".footer-plane--bg");
    const studioPlane = footerScene.querySelector(".footer-plane--studio");
    const fgPlane = footerScene.querySelector(".footer-plane--fg");
    const wordmark = footerScene.querySelector(".footer__wordmark");

    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const smoothstep = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };

    const syncFooter = (p) => {
      if (bgPlane) bgPlane.style.transform = `translate3d(0, ${((1 - p) * 3.0 - 1.5).toFixed(2)}%, 0) scale(${(1.06 - p * 0.04).toFixed(4)})`;
      if (studioPlane) studioPlane.style.transform = `translate3d(0, ${((1 - p) * 7.5 - 2.0).toFixed(2)}%, 0) scale(${(1.12 - p * 0.07).toFixed(4)})`;
      if (fgPlane) fgPlane.style.transform = `translate3d(0, ${((1 - p) * 13.5 - 2.5).toFixed(2)}%, 0) scale(${(1.19 - p * 0.11).toFixed(4)})`;
      if (wordmark) {
        const riseP = smoothstep(0.18, 0.86, p);
        const y = (1 - riseP) * (state.vw <= 720 ? 52 : 68);
        wordmark.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0)`;
        wordmark.style.opacity = (0.08 + riseP * 0.92).toFixed(3);
      }
    };

    syncFooter(0);
    ScrollTrigger.create({
      trigger: footerScene,
      start: "top bottom",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (s) => syncFooter(s.progress),
    });

    if (!state.isTouch) {
      let active = false;
      ScrollTrigger.create({
        trigger: footerScene,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => { active = s.isActive; },
      });

      const imgsBg = bgPlane?.querySelectorAll("img") || [];
      const imgsSt = studioPlane?.querySelectorAll("img") || [];
      const imgsFg = fgPlane?.querySelectorAll("img") || [];

      footerScene.addEventListener("pointermove", (e) => {
        if (!active) return;
        const nx = e.clientX / state.vw - 0.5;
        const ny = e.clientY / state.vh - 0.5;
        imgsBg.forEach((el) => { el.style.transform = `translate3d(${(nx * -6).toFixed(1)}px, ${(ny * -4).toFixed(1)}px, 0)`; });
        imgsSt.forEach((el) => { el.style.transform = `translate3d(${(nx * -14).toFixed(1)}px, ${(ny * -9).toFixed(1)}px, 0)`; });
        imgsFg.forEach((el) => { el.style.transform = `translate3d(${(nx * -26).toFixed(1)}px, ${(ny * -16).toFixed(1)}px, 0)`; });
      }, { passive: true });
    }
  }

  const waBar = document.querySelector(".mobile-wa-bar");
  const footer = document.querySelector(".footer");
  const heroEl = document.getElementById("hero");
  if (waBar && footer) {
    const syncWaBar = () => {
      const y = window.scrollY || 0;
      const pastHero = y > (heroEl ? state.vh * 0.85 : 240);
      const footTop = footer.getBoundingClientRect().top;
      const nearFooter = footTop < state.vh;
      waBar.classList.toggle("is-hidden", !pastHero || nearFooter);
    };
    syncWaBar();
    if (state.lenis) state.lenis.on("scroll", syncWaBar);
    else window.addEventListener("scroll", syncWaBar, { passive: true });
  }
}

export function initShared() {
  initViewportCache();
  initSmoothScroll();
  initThemeToggle();
  initNav();
  initEnquiryDrawer();
  initSiteViewer();
  initCopyChips();
  initTextRollLinks();
  initPageTransitions();
  initCursorAndMagnetics();
  initMotionSwitch();
  initFooterMotion();
}
