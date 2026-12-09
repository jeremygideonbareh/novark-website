/**
 * novark v2 — Home Choreography
 * HALDE/Scrollcraft 4-Plane Hero Parallax + Blue-Hour Relight
 * + Duo Studio Kinetic va• Anchor + Staggered Work + Full-Bleed Services Bands
 */
import { initShared, state } from "./core.js";
import { SERVICES, PROCESS_STEPS, CLIENT_ROSTER, PROJECTS } from "./data.js";

function renderDynamicSections() {
  const useSmall = state.isTouch || state.vw < 760;

  // 1. Selected Work (Duo asymmetric 2-col staggered layout of 4 live sites)
  const teaserEl = document.getElementById("work-teaser");
  if (teaserEl) {
    const featured = PROJECTS.filter((p) => p.featured).slice(0, 4);
    teaserEl.innerHTML = featured
      .map(
        (p) => `
      <article class="teaser-card">
        <a href="work.html#${p.id}" data-cursor="View">
          <div class="teaser-card__media" data-clip-reveal>
            <img src="${useSmall ? p.desktopImgS : p.desktopImg}" alt="${p.client} — ${p.categoryLabel}" loading="lazy" decoding="async" />
          </div>
          <div class="teaser-card__foot">
            <h3 class="teaser-card__name">${p.client}</h3>
            <span class="t-kicker">${p.categoryLabel} · ${p.year}</span>
          </div>
        </a>
      </article>`
      )
      .join("");
  }

  // 2. Services (Duo full-bleed alternating Stone / Vermilion horizontal bands)
  const servicesEl = document.getElementById("services-list");
  if (servicesEl) {
    servicesEl.innerHTML = SERVICES.map((s) => {
      const bandCls = s.tone === "accent" ? "service-band--accent" : "service-band--stone";
      const btnCls = s.tone === "accent" ? "btn--light" : "btn--primary";
      return `
      <article class="service-band ${bandCls}" data-service-band="${s.id}">
        <div class="container service-band__grid">
          <div>
            <span class="t-kicker">${s.num} · ${s.kicker}</span>
            <h3 class="t-display service-band__title">${s.title}</h3>
            <p class="service-band__summary">${s.summary}</p>
            <ul class="service-band__tags">
              ${s.deliverables.map((d) => `<li>${d}</li>`).join("")}
            </ul>
            <button type="button" class="btn ${btnCls} btn-magnetic" data-open-enquiry data-service="${s.title}" data-cursor="Enquire">
              ${s.ctaLabel}
            </button>
          </div>
          <div class="service-band__media">
            <img src="${useSmall ? s.imgS : s.img}" alt="${s.alt}" loading="lazy" decoding="async" data-band-parallax />
          </div>
        </div>
      </article>`;
    }).join("");
  }

  // 3. Process steps
  const processEl = document.getElementById("process-steps");
  if (processEl) {
    processEl.innerHTML = PROCESS_STEPS.map(
      (step, i) => `
      <div class="process-step" data-process-step="${i}">
        <span class="process-step__dot" aria-hidden="true"></span>
        <span class="t-kicker">${step.num}</span>
        <h3 class="process-step__title">${step.title}</h3>
        <p class="process-step__copy">${step.copy}</p>
      </div>`
    ).join("");
  }

  // 4. Duo Numbered Client Roster
  const rosterEl = document.getElementById("client-roster");
  if (rosterEl) {
    rosterEl.innerHTML = CLIENT_ROSTER.map(
      (c) => `
      <div class="client-row">
        <span class="t-kicker">${c.num}</span>
        <span class="client-row__name">${c.name}</span>
        <span class="client-row__muted">${c.scope}</span>
        <span class="client-row__muted client-row__city">${c.city}</span>
        <span class="t-kicker client-row__year">${c.year}</span>
      </div>`
    ).join("");
  }
}

async function runLoader() {
  const loader = document.getElementById("loader");
  const fromTransition = state.fromTransition || sessionStorage.getItem("novark_wipe") === "1";

  if (!loader || state.motionOff || fromTransition) {
    if (loader) loader.hidden = true;
    return;
  }

  const gsap = window.gsap;
  const pctEl = document.getElementById("loader-pct");
  const mark = loader.querySelector(".loader__mark");
  const thumbs = loader.querySelectorAll(".loader__thumb");

  if (gsap) {
    const tl = gsap.timeline();
    if (mark) tl.from(mark, { scale: 0.72, opacity: 0, duration: 0.5, ease: "expo.out" }, 0);
    if (thumbs.length) {
      tl.from(thumbs, { scale: 1.08, opacity: 0, x: (i) => (i === 0 ? 22 : -22), duration: 0.55, ease: "expo.out" }, 0.12);
    }
    const counter = { v: 0 };
    await new Promise((resolve) => {
      gsap.to(counter, {
        v: 100,
        duration: 0.72,
        ease: "power2.out",
        onUpdate: () => {
          if (pctEl) pctEl.textContent = `${Math.round(counter.v)}%`;
        },
        onComplete: () => {
          gsap.to(loader, {
            yPercent: -100,
            duration: 0.55,
            ease: "expo.inOut",
            onComplete: () => {
              loader.hidden = true;
              resolve();
            },
          });
        },
      });
    });
  } else {
    loader.hidden = true;
  }
}

function initHeroParallax() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const hero = document.getElementById("hero");
  if (!hero || !gsap || !ScrollTrigger || state.motionOff) return;

  const bgPlane = hero.querySelector(".hero-plane--bg");
  const studioPlane = hero.querySelector(".hero-plane--studio");
  const fgPlane = hero.querySelector(".hero-plane--fg");
  const h1 = hero.querySelector(".hero-sandwich__h1");
  const skyDusk = hero.querySelector(".hero-sky-dusk");
  const duskImgs = hero.querySelectorAll(".hero-dusk");
  const topHud = hero.querySelector(".hero-hud__top");
  const clockEl = document.getElementById("hero-clock");
  const phaseEl = document.getElementById("hero-phase");

  // Entrance reveal on headline
  gsap.from(h1, { yPercent: 18, opacity: 0, duration: 0.9, ease: "expo.out", clearProps: "transform,opacity" });

  let lastBucket = -1;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  // Scroll-linked 4-plane depth separation + sandwiched headline tuck + blue-hour relight
  ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (s) => {
      const p = s.progress;
      const duskT = clamp((p - 0.14) / 0.58);
      const inkT = smoothstep(0.32, 0.52, duskT);

      if (bgPlane) bgPlane.style.transform = `translate3d(0, ${(-p * 2.5).toFixed(2)}%, 0) scale(${(1 + p * 0.05).toFixed(4)})`;
      if (studioPlane) studioPlane.style.transform = `translate3d(0, ${(-p * 6.5).toFixed(2)}%, 0) scale(${(1 + p * 0.11).toFixed(4)})`;
      if (fgPlane) fgPlane.style.transform = `translate3d(0, ${(-p * 11.5).toFixed(2)}%, 0) scale(${(1 + p * 0.17).toFixed(4)})`;
      if (skyDusk) skyDusk.style.opacity = duskT.toFixed(3);

      if (h1) {
        // Tuck headline behind the ridge cleanly without peeking letter stubs or muddy mid-gray contrast
        const tuckY = state.vw <= 720 ? p * 30 : p * 42;
        const h1Alpha = 1 - smoothstep(0.56, 0.86, p);
        h1.style.transform = `translate3d(0, ${tuckY.toFixed(2)}%, 0)`;
        h1.style.opacity = h1Alpha.toFixed(3);
        const r = Math.round(lerp(20, 248, inkT));
        const g = Math.round(lerp(20, 248, inkT));
        const b = Math.round(lerp(19, 245, inkT));
        h1.style.color = `rgb(${r},${g},${b})`;
      }
      if (topHud) {
        const c = Math.round(lerp(24, 245, inkT));
        topHud.style.color = `rgb(${c},${c},${c})`;
      }

      duskImgs.forEach((img) => {
        img.style.opacity = duskT.toFixed(3);
      });

      const bucket = p < 0.32 ? 0 : p < 0.66 ? 1 : 2;
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        if (clockEl && phaseEl) {
          if (bucket === 0) {
            clockEl.textContent = "14:15";
            phaseEl.textContent = "OVERCAST DAY · SHILLONG";
          } else if (bucket === 1) {
            clockEl.textContent = "16:20";
            phaseEl.textContent = "DUSK FALLING · RIDGE";
          } else {
            clockEl.textContent = "17:40";
            phaseEl.textContent = "BLUE HOUR · STUDIO LIT";
          }
        }
      }
    },
  });

  // Subtle fine-pointer ambient depth tilt on hero layers (only when hero visible)
  if (!state.isTouch) {
    let active = true;
    ScrollTrigger.create({
      trigger: hero,
      start: "top bottom",
      end: "bottom top",
      onToggle: (s) => { active = s.isActive; },
    });

    const imgsBg = bgPlane?.querySelectorAll("img") || [];
    const imgsSt = studioPlane?.querySelectorAll("img") || [];
    const imgsFg = fgPlane?.querySelectorAll("img") || [];

    hero.addEventListener("pointermove", (e) => {
      if (!active) return;
      const nx = e.clientX / state.vw - 0.5;
      const ny = e.clientY / state.vh - 0.5;
      imgsBg.forEach((el) => { el.style.transform = `translate3d(${(nx * -6).toFixed(1)}px, ${(ny * -4).toFixed(1)}px, 0)`; });
      imgsSt.forEach((el) => { el.style.transform = `translate3d(${(nx * -14).toFixed(1)}px, ${(ny * -9).toFixed(1)}px, 0)`; });
      imgsFg.forEach((el) => { el.style.transform = `translate3d(${(nx * -26).toFixed(1)}px, ${(ny * -16).toFixed(1)}px, 0)`; });
    }, { passive: true });
  }
}

function initDuoAnimations() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || state.motionOff) return;

  // 1. Duo Studio 5-Phase Sticky va• Logo Choreography
  const anchorSection = document.getElementById("studio-anchor");
  const spacer = document.getElementById("anchor-collapse-spacer");
  const anchorRow = document.getElementById("anchor-row");
  const anchorLeft = document.getElementById("anchor-slot-left");
  const anchorRight = document.getElementById("anchor-slot-right");
  const anchorMedia = document.getElementById("anchor-media");
  if (anchorSection && spacer && anchorRow && anchorLeft && anchorRight && anchorMedia) {
    const eyebrowEl = anchorSection.querySelector(".anchor-eyebrow");
    const titleEl = anchorSection.querySelector(".anchor-title");
    const descEl = anchorSection.querySelector(".anchor-desc");
    const redWraps = anchorSection.querySelectorAll(".anchor-red-wrap");
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

    let dx = 220;
    let rowLift = 48;

    const measureAnchor = () => {
      const markH = anchorLeft.offsetHeight || 200;
      const mediaW = anchorMedia.offsetWidth || 420;
      const overlap = markH * (10.4 / 92);
      const gap = state.vw <= 720 ? 12 : 24;
      dx = mediaW / 2 + gap + overlap / 2;
      rowLift = Math.max(24, ((titleEl?.offsetHeight || 0) + (eyebrowEl?.offsetHeight || 0)) * 0.34);
    };

    const applyAnchorProgress = (p) => {
      const collapseP = clamp((p - 0.05) / 0.47);
      const liftP = clamp((p - 0.44) / 0.30);
      const redP = clamp((p - 0.56) / 0.38);

      anchorLeft.style.transform = `translate3d(${(-dx * (1 - collapseP)).toFixed(2)}px, 0, 0)`;
      anchorRight.style.transform = `translate3d(${(dx * (1 - collapseP)).toFixed(2)}px, 0, 0)`;

      const clipPct = (collapseP * 50).toFixed(2);
      anchorMedia.style.clipPath = `inset(0% ${clipPct}% 0% ${clipPct}%)`;
      anchorMedia.style.opacity = collapseP >= 0.985 ? "0" : "1";

      [eyebrowEl, titleEl, descEl].forEach((el) => {
        if (!el) return;
        el.style.transform = `translate3d(0, ${(-72 * liftP).toFixed(1)}px, 0)`;
        el.style.opacity = (1 - liftP).toFixed(3);
      });

      anchorRow.style.transform = `translate3d(0, ${(-rowLift * liftP).toFixed(1)}px, 0)`;

      const botInset = ((1 - redP) * 100).toFixed(2);
      redWraps.forEach((wrap) => {
        wrap.style.clipPath = `inset(0% 0% ${botInset}% 0%)`;
      });
    };

    measureAnchor();
    applyAnchorProgress(0);
    ScrollTrigger.addEventListener("refreshInit", measureAnchor);
    ScrollTrigger.create({
      trigger: "#studio-anchor",
      start: "top top",
      end: () => `+=${spacer.offsetHeight || Math.round(state.vh * 1.15)}`,
      scrub: true,
      onUpdate: (s) => applyAnchorProgress(s.progress),
      onRefresh: (s) => {
        measureAnchor();
        applyAnchorProgress(s.progress);
      },
    });
  }

  // 2. Selected Work clip-path reveals + inner image parallax
  document.querySelectorAll("[data-clip-reveal]").forEach((box) => {
    gsap.fromTo(
      box,
      { clipPath: "inset(14% 0% 14% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: box, start: "top 84%", once: true },
      }
    );
    const img = box.querySelector("img");
    if (img) {
      gsap.fromTo(
        img,
        { yPercent: -8 },
        { yPercent: 8, ease: "none", scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: true } }
      );
    }
  });

  // 3. Scrubbed Manifesto words
  const manifesto = document.getElementById("manifesto-text");
  if (manifesto) {
    const words = manifesto.textContent.trim().split(/\s+/);
    manifesto.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(" ");
    gsap.to("#manifesto-text .word", {
      opacity: 1,
      stagger: 0.04,
      ease: "none",
      scrollTrigger: { trigger: manifesto, start: "top 82%", end: "bottom 42%", scrub: true },
    });
  }

  // 4. Proof counters
  document.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = Number(el.dataset.countTo || 0);
    const suffix = el.dataset.countSuffix || "";
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 86%",
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          v: target,
          duration: 0.75,
          ease: "expo.out",
          onUpdate: () => {
            const next = `${Math.round(obj.v)}${suffix}`;
            if (el.textContent !== next) el.textContent = next;
          },
        });
      },
    });
  });

  // 5. Full-bleed Services band image parallax
  document.querySelectorAll("[data-band-parallax]").forEach((img) => {
    gsap.fromTo(
      img,
      { yPercent: -7 },
      { yPercent: 7, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } }
    );
  });

  // 6. Process SVG line-draw + dot illumination
  const processLine = document.getElementById("process-line");
  const processSteps = document.querySelectorAll("[data-process-step]");
  if (processLine) {
    const len = processLine.getTotalLength();
    processLine.style.strokeDasharray = `${len}`;
    processLine.style.strokeDashoffset = `${len}`;
    ScrollTrigger.create({
      trigger: "#process-wrap",
      start: "top 72%",
      end: "bottom 55%",
      scrub: true,
      onUpdate: (s) => {
        processLine.style.strokeDashoffset = `${(len * (1 - s.progress)).toFixed(1)}`;
        processSteps.forEach((step, idx) => {
          step.classList.toggle("is-lit", s.progress >= idx * 0.31);
        });
      },
    });
  } else {
    processSteps.forEach((step) => step.classList.add("is-lit"));
  }

  ScrollTrigger.refresh();
}

renderDynamicSections();
initShared();
runLoader().then(() => {
  initHeroParallax();
  initDuoAnimations();
});
