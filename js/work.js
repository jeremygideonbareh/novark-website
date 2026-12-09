/**
 * novark v2 — Work Page Controller (Duo Studio /work recreation)
 * Discipline filters + Grid (2-col edge-to-edge) / Gallery (desktop+mobile) / List (cursor preview)
 * + Accessible Project Inspection Modal.
 */
import { initShared, state } from "./core.js";
import { PROJECTS } from "./data.js";

let currentFilter = "all";
let currentView = "grid";

function getFiltered() {
  return currentFilter === "all" ? PROJECTS : PROJECTS.filter((p) => p.category === currentFilter);
}

function renderGrid(list) {
  const el = document.getElementById("view-grid");
  if (!el) return;
  const small = state.isTouch || state.vw < 760;
  el.innerHTML = list
    .map(
      (p) => `
    <button type="button" class="duo-tile" data-inspect="${p.id}" data-cursor="Inspect" aria-label="Inspect ${p.client}">
      <div class="duo-tile__media">
        <img src="${small ? p.desktopImgS : p.desktopImg}" alt="${p.client} — ${p.categoryLabel}" loading="lazy" decoding="async" />
      </div>
      <div class="duo-tile__meta">
        <span class="duo-tile__name">${p.client}</span>
        <span class="t-kicker">${p.categoryLabel} · ${p.year}</span>
      </div>
    </button>`
    )
    .join("");
}

function renderGallery(list) {
  const el = document.getElementById("view-gallery");
  if (!el) return;
  const small = state.isTouch || state.vw < 760;
  el.innerHTML = list
    .map(
      (p) => `
    <article class="gallery-item" id="${p.id}">
      <div class="gallery-item__stage">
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
      row.addEventListener("pointerleave", () => preview.classList.remove("is-visible"));
    });
  }
}

function renderAll() {
  const list = getFiltered();
  renderGrid(list);
  renderGallery(list);
  renderList(list);

  document.querySelectorAll(".work-view").forEach((v) => {
    v.hidden = v.dataset.viewPanel !== currentView;
  });

  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
}

function initControls() {
  if (location.hash && PROJECTS.some((p) => `#${p.id}` === location.hash)) {
    currentView = "gallery";
    document.querySelectorAll("[data-view-btn]").forEach((b) => {
      const active = b.dataset.viewBtn === "gallery";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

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
}

renderAll();
initControls();
initShared();

if (window.gsap && !state.motionOff) {
  window.gsap.from(".page-head .split-line__inner", {
    yPercent: 115, duration: 0.85, stagger: 0.08, ease: "expo.out", clearProps: "transform",
  });
}
