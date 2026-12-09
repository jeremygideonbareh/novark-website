/**
 * novark — Work Page Controller
 * Discipline filters + Gallery / Filmstrip (Obys-style) / List (Duo-style)
 * + Accessible Project Inspection Modal + Deep-link hash opening.
 */
import { initShared, setBackgroundInert, state, trapFocusIn } from "./core.js";
import { PROJECTS } from "./data.js";

let currentFilter = "all";
let currentView = "gallery";
let filmIdx = 0;

function getFiltered() {
  return currentFilter === "all" ? PROJECTS : PROJECTS.filter((p) => p.category === currentFilter);
}

function renderGallery(list) {
  const el = document.getElementById("view-gallery");
  if (!el) return;
  const small = state.isTouch || state.vw < 760;
  el.innerHTML = list
    .map(
      (p) => `
    <article class="gallery-item" id="${p.id}">
      <div class="gallery-item__stage" data-clip-reveal>
        <img class="gallery-item__desktop" src="${small ? p.desktopImgS : p.desktopImg}" alt="${p.client} desktop showcase" loading="lazy" decoding="async" />
        <img class="gallery-item__mobile" src="${p.mobileImg}" alt="${p.client} mobile screen" loading="lazy" decoding="async" />
      </div>
      <div class="gallery-item__meta">
        <span class="t-kicker">${p.num} · ${p.categoryLabel} · ${p.year}</span>
        <h2 class="t-display gallery-item__title">${p.client}</h2>
        <p class="gallery-item__outcome">${p.outcome}</p>
        <ul class="service-band__tags" style="margin-bottom:8px;">
          ${p.tags.map((t) => `<li>${t}</li>`).join("")}
        </ul>
        <div class="gallery-item__links">
          <button type="button" class="btn btn--primary btn-magnetic" data-inspect="${p.id}" data-cursor="Inspect">Inspect views</button>
          ${p.liveUrl ? `<a class="btn btn--ghost" href="${p.liveUrl}" target="_blank" rel="noopener" data-cursor="Live">Visit live site &nearr;</a>` : `<button type="button" class="btn btn--ghost" data-open-enquiry data-service="${p.categoryLabel}">Request prototype</button>`}
        </div>
      </div>
    </article>`
    )
    .join("");
}

function updateFilmstripPosition(list) {
  const track = document.getElementById("filmstrip-track");
  const slides = document.querySelectorAll(".film-slide");
  const railBtns = document.querySelectorAll(".film-rail__btn");
  const metaTitle = document.getElementById("film-active-title");
  const metaSub = document.getElementById("film-active-sub");
  if (!track || !slides.length) return;

  filmIdx = Math.max(0, Math.min(list.length - 1, filmIdx));
  slides.forEach((s, i) => s.classList.toggle("is-active", i === filmIdx));
  railBtns.forEach((b, i) => b.classList.toggle("is-active", i === filmIdx));

  const active = list[filmIdx];
  if (metaTitle && active) metaTitle.textContent = active.client;
  if (metaSub && active) metaSub.textContent = `${active.categoryLabel} · ${active.outcome}`;

  if (state.isTouch) {
    const activeSlide = slides[filmIdx];
    const stage = track.parentElement;
    if (activeSlide && stage) {
      const targetLeft = activeSlide.offsetLeft - (stage.clientWidth - activeSlide.offsetWidth) * 0.5;
      stage.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  } else {
    const activeSlide = slides[filmIdx];
    const stage = track.parentElement;
    if (activeSlide && stage) {
      const stageW = stage.clientWidth;
      const slideCenter = activeSlide.offsetLeft + activeSlide.offsetWidth * 0.5;
      const tx = stageW * 0.5 - slideCenter;
      track.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    }
  }
}

function renderFilmstrip(list) {
  const track = document.getElementById("filmstrip-track");
  const indexEl = document.getElementById("film-rail-index");
  if (!track || !indexEl) return;
  const small = state.isTouch || state.vw < 760;

  track.innerHTML = list
    .map(
      (p, i) => `
    <div class="film-slide ${i === filmIdx ? "is-active" : ""}" data-film-slide="${i}">
      <button type="button" class="film-slide__frame" data-cursor="Inspect" data-inspect="${p.id}" aria-label="Inspect ${p.client}">
        <img src="${small ? p.desktopImgS : p.desktopImg}" alt="${p.client} preview" loading="lazy" decoding="async" />
      </button>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:14px;">
        <span class="t-kicker">${p.num} · ${p.categoryLabel}</span>
        ${p.liveUrl ? `<a class="btn-link" href="${p.liveUrl}" target="_blank" rel="noopener">Visit live &nearr;</a>` : `<span class="t-kicker">Prototype</span>`}
      </div>
    </div>`
    )
    .join("");

  indexEl.innerHTML = list
    .map(
      (p, i) => `
    <button type="button" class="film-rail__btn ${i === filmIdx ? "is-active" : ""}" data-film-jump="${i}">
      ${p.num} ${p.client}
    </button>`
    )
    .join("");

  requestAnimationFrame(() => updateFilmstripPosition(list));
}

function renderList(list) {
  const el = document.getElementById("work-list-rows");
  if (!el) return;
  el.innerHTML = list
    .map(
      (p) => `
    <div class="work-row" data-preview="${p.desktopImgS}">
      <span class="t-kicker">${p.num}</span>
      <span class="work-row__client">${p.client}</span>
      <span class="work-row__type t-kicker">${p.categoryLabel}</span>
      <span class="work-row__year t-kicker">${p.year}</span>
      <div class="work-row__actions">
        <button type="button" class="btn-link" data-inspect="${p.id}">Inspect</button>
        ${p.liveUrl ? `<a class="btn-link" href="${p.liveUrl}" target="_blank" rel="noopener">Live &nearr;</a>` : ""}
      </div>
    </div>`
    )
    .join("");

  // Damped cursor preview thumbnail for List view
  const preview = document.getElementById("list-preview");
  const previewImg = preview?.querySelector("img");
  if (preview && previewImg && !state.isTouch && !state.motionOff) {
    el.querySelectorAll(".work-row").forEach((row) => {
      row.addEventListener("pointerenter", () => {
        previewImg.src = row.dataset.preview;
        preview.classList.add("is-visible");
      });
      row.addEventListener("pointermove", (e) => {
        preview.style.transform = `translate3d(${(e.clientX + 24).toFixed(1)}px, ${(e.clientY - 90).toFixed(1)}px, 0)`;
      });
      row.addEventListener("pointerleave", () => {
        preview.classList.remove("is-visible");
      });
    });
  }
}

function renderAll() {
  const list = getFiltered();
  if (filmIdx >= list.length) filmIdx = 0;
  renderGallery(list);
  renderFilmstrip(list);
  renderList(list);

  document.querySelectorAll(".work-view").forEach((v) => {
    v.hidden = v.dataset.viewPanel !== currentView;
  });

  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
}

function initModal() {
  const modal = document.getElementById("work-modal");
  if (!modal) return;
  const closeBtns = modal.querySelectorAll("[data-close-modal]");
  let lastTrigger = null;

  const openModal = (projId, trigger) => {
    const p = PROJECTS.find((item) => item.id === projId);
    if (!p) return;
    lastTrigger = trigger || document.activeElement;
    modal.querySelector("#modal-kicker").textContent = `${p.num} · ${p.categoryLabel} · ${p.year}`;
    modal.querySelector("#modal-title").textContent = p.client;
    modal.querySelector("#modal-outcome").textContent = p.outcome;
    modal.querySelector("#modal-desktop-img").src = p.desktopImg;
    modal.querySelector("#modal-desktop-img").alt = `${p.client} desktop view`;
    modal.querySelector("#modal-mobile-img").src = p.mobileImg;
    modal.querySelector("#modal-mobile-img").alt = `${p.client} mobile view`;

    const liveLink = modal.querySelector("#modal-live-link");
    if (p.liveUrl) {
      liveLink.hidden = false;
      liveLink.href = p.liveUrl;
    } else {
      liveLink.hidden = true;
    }
    const enqBtn = modal.querySelector("#modal-enq-btn");
    if (enqBtn) enqBtn.dataset.service = p.categoryLabel;

    modal.hidden = false;
    document.body.classList.add("is-overlay-open");
    setBackgroundInert(true);
    if (state.lenis) state.lenis.stop();
    modal.querySelector("[data-close-modal]")?.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.classList.remove("is-overlay-open");
    setBackgroundInert(false);
    if (state.lenis) state.lenis.start();
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-inspect]");
    if (!btn) return;
    openModal(btn.dataset.inspect, btn);
  });

  closeBtns.forEach((b) => b.addEventListener("click", closeModal));
  trapFocusIn(modal, closeModal);
}

function initControls() {
  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderAll();
      if (state.lenis) state.lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
    });
  });

  document.querySelectorAll("[data-view-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentView = btn.dataset.viewBtn;
      document.querySelectorAll("[data-view-btn]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderAll();
      if (state.lenis) state.lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
    });
  });

  document.getElementById("film-prev")?.addEventListener("click", () => {
    filmIdx = Math.max(0, filmIdx - 1);
    updateFilmstripPosition(getFiltered());
  });
  document.getElementById("film-next")?.addEventListener("click", () => {
    const list = getFiltered();
    filmIdx = Math.min(list.length - 1, filmIdx + 1);
    updateFilmstripPosition(list);
  });

  document.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-film-jump]");
    if (!jump) return;
    filmIdx = Number(jump.dataset.filmJump || 0);
    updateFilmstripPosition(getFiltered());
  });

  window.addEventListener("keydown", (e) => {
    if (currentView !== "filmstrip") return;
    if (e.key === "ArrowRight") {
      const list = getFiltered();
      filmIdx = Math.min(list.length - 1, filmIdx + 1);
      updateFilmstripPosition(list);
    } else if (e.key === "ArrowLeft") {
      filmIdx = Math.max(0, filmIdx - 1);
      updateFilmstripPosition(getFiltered());
    }
  });

  // Touch swipe sync for Filmstrip
  const filmStage = document.querySelector(".filmstrip-stage");
  if (filmStage && state.isTouch) {
    let swipeTimer = null;
    filmStage.addEventListener(
      "scroll",
      () => {
        clearTimeout(swipeTimer);
        swipeTimer = setTimeout(() => {
          const slides = document.querySelectorAll(".film-slide");
          if (!slides.length) return;
          const center = filmStage.scrollLeft + filmStage.clientWidth * 0.5;
          let best = 0;
          let bestDist = Infinity;
          slides.forEach((s, i) => {
            const d = Math.abs(s.offsetLeft + s.offsetWidth * 0.5 - center);
            if (d < bestDist) {
              bestDist = d;
              best = i;
            }
          });
          if (best !== filmIdx) {
            filmIdx = best;
            const list = getFiltered();
            slides.forEach((s, i) => s.classList.toggle("is-active", i === filmIdx));
            document.querySelectorAll(".film-rail__btn").forEach((b, i) => b.classList.toggle("is-active", i === filmIdx));
            const active = list[filmIdx];
            const metaTitle = document.getElementById("film-active-title");
            const metaSub = document.getElementById("film-active-sub");
            if (metaTitle && active) metaTitle.textContent = active.client;
            if (metaSub && active) metaSub.textContent = `${active.categoryLabel} · ${active.outcome}`;
          }
        }, 70);
      },
      { passive: true }
    );
  }

  window.addEventListener("resize", () => {
    if (currentView === "filmstrip") updateFilmstripPosition(getFiltered());
  });
}

renderAll();
initShared();
initControls();
initModal();

if (window.gsap && !state.motionOff) {
  window.gsap.from(".page-head .split-line__inner", {
    yPercent: 115,
    duration: 0.85,
    stagger: 0.08,
    ease: "expo.out",
    clearProps: "transform",
  });
}
