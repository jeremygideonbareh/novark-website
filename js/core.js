/**
 * novark v2 — Shared UI, AM/PM Theme Switch, Lenis/GSAP Bootstrap,
 * Duo Full-Screen Menu, WhatsApp Enquiry Drawer, Page Transitions & Motion Switch.
 */
import { NOVARK_CONFIG } from "./data.js";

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

export function initFooterMotion() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (gsap && ScrollTrigger && !state.motionOff) {
    const wordmark = document.querySelector(".footer__wordmark");
    if (wordmark) {
      gsap.from(wordmark, {
        yPercent: 28, opacity: 0, duration: 0.9, ease: "expo.out",
        scrollTrigger: { trigger: ".footer", start: "top 75%", once: true },
      });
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
  initPageTransitions();
  initCursorAndMagnetics();
  initMotionSwitch();
  initFooterMotion();
}
