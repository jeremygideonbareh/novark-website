/**
 * novark — Home Page Choreography
 * Parallel loader + 3D scene boot, P-object ScrollTriggers,
 * scrubbed manifesto, proof counters, 4-layer Services parallax,
 * SVG Process line-draw, and Selected Work clip-path reveals.
 */
import { initShared, state } from "./core.js";
import { SERVICES, PROCESS_STEPS, CLIENT_ROSTER, PROJECTS, NOVARK_CONFIG } from "./data.js";

window.NOVARK_P = { hero: 0, turn: 0, open: 0, reform: 0, exit: 0 };

function renderDynamicSections() {
  // 1. Client roster (Duo-inspired numbered wall)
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

  // 2. Services (3 full-width horizontal bands with 4-layer parallax stage)
  const servicesEl = document.getElementById("services-list");
  if (servicesEl) {
    const suffix = state.isTouch || state.vw < 760 ? "-s.webp" : ".webp";
    servicesEl.innerHTML = SERVICES.map(
      (s) => `
      <article class="service-band" data-service-band="${s.id}">
        <div class="container service-band__grid">
          <div>
            <div class="service-band__meta">
              <span class="t-kicker">${s.num} / 03</span>
              <span class="t-kicker">${s.kicker}</span>
            </div>
            <h3 class="t-display service-band__title">${s.title}</h3>
            <p class="service-band__summary">${s.summary}</p>
            <ul class="service-band__tags">
              ${s.deliverables.map((d) => `<li>${d}</li>`).join("")}
            </ul>
            <button type="button" class="btn btn--primary btn-magnetic" data-open-enquiry data-service="${s.title}" data-cursor="Enquire">
              ${s.ctaLabel}
            </button>
          </div>
          <div>
            <div class="parallax-stage" data-parallax-stage>
              <div class="parallax-slot" data-depth="0.06"><img class="parallax-layer" data-depth="0.06" src="${s.basePath}-l0${suffix}" alt="${s.alt}" loading="lazy" decoding="async" /></div>
              <div class="parallax-slot" data-depth="0.18"><img class="parallax-layer" data-depth="0.18" src="${s.basePath}-l1${suffix}" alt="" aria-hidden="true" loading="lazy" decoding="async" /></div>
              <div class="parallax-slot" data-depth="0.32"><img class="parallax-layer" data-depth="0.32" src="${s.basePath}-l2${suffix}" alt="" aria-hidden="true" loading="lazy" decoding="async" /></div>
              <div class="parallax-slot" data-depth="0.48"><img class="parallax-layer" data-depth="0.48" src="${s.basePath}-l3${suffix}" alt="" aria-hidden="true" loading="lazy" decoding="async" /></div>
            </div>
            <p class="parallax-credit">Studio still life · layered depth</p>
          </div>
        </div>
      </article>`
    ).join("");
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

  // 4. Selected work teaser (first 3 featured live projects)
  const teaserEl = document.getElementById("work-teaser");
  if (teaserEl) {
    const featured = PROJECTS.filter((p) => p.featured).slice(0, 3);
    const useSmall = state.isTouch || state.vw < 760;
    teaserEl.innerHTML = featured
      .map(
        (p) => `
      <article class="teaser-card">
        <a href="work.html#${p.id}" data-cursor="View">
          <div class="teaser-card__media" data-clip-reveal>
            <img src="${useSmall ? p.desktopImgS : p.desktopImg}" alt="${p.client} — ${p.categoryLabel} live preview" loading="lazy" decoding="async" />
            <span class="teaser-card__pill">${p.categoryLabel}</span>
          </div>
          <div class="teaser-card__foot">
            <h3 class="teaser-card__name">${p.client}</h3>
            <span class="t-kicker">${p.num} · ${p.year}</span>
          </div>
        </a>
      </article>`
      )
      .join("");
  }
}

async function runLoaderAndScene() {
  const loader = document.getElementById("loader");
  const fromTransition = sessionStorage.getItem("novark_wipe") === "1";

  // Start 3D scene import in parallel with loader animation
  const scenePromise = !state.motionOff
    ? import("./scene.js").then((m) => m.initScene(window.NOVARK_P)).catch((err) => console.warn("3D scene fallback:", err))
    : Promise.resolve();

  if (!loader || state.motionOff || fromTransition) {
    if (loader) loader.hidden = true;
    await scenePromise;
    return;
  }

  const gsap = window.gsap;
  const pctEl = document.getElementById("loader-pct");
  const leftLeg = document.getElementById("ld-peak-left");
  const rightLeg = document.getElementById("ld-peak-right");
  const dot = document.getElementById("ld-dot");
  const wings = document.querySelectorAll(".ld-wing");
  const startMs = performance.now();

  if (gsap) {
    const tl = gsap.timeline();
    if (leftLeg && rightLeg) {
      tl.from(leftLeg, { x: -42, y: 84, opacity: 0, duration: 0.42, ease: "expo.out" }, 0)
        .from(rightLeg, { x: 42, y: 84, opacity: 0, duration: 0.42, ease: "expo.out" }, 0);
    }
    if (dot) {
      tl.fromTo(
        dot,
        { attr: { cy: 22 }, opacity: 0 },
        { attr: { cy: 158 }, opacity: 1, duration: 0.42, ease: "bounce.out" },
        0.34
      );
    }
    if (wings.length) {
      tl.from(wings, { opacity: 0, x: (i) => (i === 0 ? 28 : -28), duration: 0.48, ease: "expo.out" }, 0.62);
    }
    const counter = { v: 0 };
    gsap.to(counter, {
      v: 100,
      duration: 1.05,
      ease: "power2.out",
      onUpdate: () => {
        if (pctEl) pctEl.textContent = `${Math.round(counter.v)}%`;
      },
    });
  }

  const minHold = new Promise((r) => setTimeout(r, 750));
  const failsafe = new Promise((r) => setTimeout(r, state.isTouch ? 2400 : 3000));
  await Promise.race([Promise.all([scenePromise, minHold]), failsafe]);

  // Ensure loader stays at least 600ms
  const elapsed = performance.now() - startMs;
  if (elapsed < 600) await new Promise((r) => setTimeout(r, 600 - elapsed));

  if (gsap) {
    await new Promise((resolve) => {
      gsap.to(loader, {
        yPercent: -100,
        duration: 0.68,
        ease: "expo.inOut",
        onComplete: () => {
          loader.hidden = true;
          resolve();
        },
      });
    });
  } else {
    loader.hidden = true;
  }
}

function initHomeScroll() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || state.motionOff) return;

  // 1. Hero split-line entrance
  gsap.from(".hero .split-line__inner", {
    yPercent: 115,
    duration: 0.95,
    stagger: 0.08,
    ease: "expo.out",
    clearProps: "transform",
  });

  // 2. Shared P-object ScrollTriggers (ONLY write numbers into NOVARK_P)
  const setBar = (id, p) => {
    const el = document.getElementById(id);
    if (el) el.style.transform = `scaleY(${p.toFixed(3)})`;
  };

  ScrollTrigger.create({
    trigger: "#hero",
    start: "top top",
    end: "bottom top",
    onUpdate: (s) => {
      window.NOVARK_P.hero = s.progress;
    },
  });

  ScrollTrigger.create({
    trigger: "#story-turn",
    start: "top top",
    end: "bottom bottom",
    onUpdate: (s) => {
      window.NOVARK_P.turn = s.progress;
      setBar("bar-turn", s.progress);
    },
  });

  const openServices = [
    { num: "01 / 03", name: "Websites", line: "Editorial design and rapid local performance built to convert." },
    { num: "02 / 03", name: "AI Chatbots", line: "Automated WhatsApp & web replies trained on your real catalogue." },
    { num: "03 / 03", name: "Online Stores", line: "Mobile-first storefronts with instant UPI & WhatsApp order flow." },
  ];
  const openNumEl = document.getElementById("open-service-num");
  const openTitleEl = document.getElementById("open-service-title");
  const openLineEl = document.getElementById("open-service-line");
  let lastOpenIdx = -1;

  ScrollTrigger.create({
    trigger: "#story-open",
    start: "top top",
    end: "bottom bottom",
    onUpdate: (s) => {
      window.NOVARK_P.open = s.progress;
      setBar("bar-open", s.progress);
      const idx = s.progress < 0.34 ? 0 : s.progress < 0.68 ? 1 : 2;
      if (idx !== lastOpenIdx) {
        lastOpenIdx = idx;
        const item = openServices[idx];
        if (openNumEl) openNumEl.textContent = item.num;
        if (openTitleEl) openTitleEl.textContent = item.name;
        if (openLineEl) openLineEl.textContent = item.line;
      }
    },
  });

  const reformTitle = document.getElementById("reform-title");
  const reformSub = document.getElementById("reform-sub");
  const stageCanvas = document.getElementById("stage");
  ScrollTrigger.create({
    trigger: "#story-reform",
    start: "top top",
    end: "bottom bottom",
    onUpdate: (s) => {
      window.NOVARK_P.reform = Math.min(1, s.progress * 1.35);
      window.NOVARK_P.exit = Math.max(0, (s.progress - 0.16) / 0.84);
      setBar("bar-reform", s.progress);
      const fadeOut = s.progress < 0.55 ? 1 : Math.max(0, 1 - (s.progress - 0.55) / 0.33);
      if (reformTitle) reformTitle.style.opacity = fadeOut.toFixed(2);
      if (reformSub) reformSub.style.opacity = fadeOut.toFixed(2);
      if (stageCanvas && s.progress < 0.96) delete stageCanvas.dataset.forceHide;
    },
    onLeave: () => {
      window.NOVARK_P.reform = 1;
      window.NOVARK_P.exit = 1;
      if (stageCanvas) stageCanvas.dataset.forceHide = "1";
    },
  });

  ScrollTrigger.create({
    trigger: "#clients",
    start: "top bottom",
    endTrigger: "#footer",
    end: "bottom bottom",
    onEnter: () => {
      window.NOVARK_P.reform = 1;
      window.NOVARK_P.exit = 1;
      if (stageCanvas) stageCanvas.dataset.forceHide = "1";
    },
    onUpdate: () => {
      window.NOVARK_P.reform = 1;
      window.NOVARK_P.exit = 1;
      if (stageCanvas) stageCanvas.dataset.forceHide = "1";
    },
    onLeaveBack: () => {
      if (stageCanvas) delete stageCanvas.dataset.forceHide;
    },
  });

  // 3. Smooth body tone interpolation (zero colour flashes)
  gsap.to("body", {
    backgroundColor: "#EAE8E0",
    ease: "none",
    scrollTrigger: {
      trigger: "#services",
      start: "top 80%",
      end: "bottom 20%",
      scrub: true,
    },
  });
  gsap.to("body", {
    backgroundColor: "#F3F2EE",
    ease: "none",
    scrollTrigger: {
      trigger: "#selected-work",
      start: "top 80%",
      end: "top 20%",
      scrub: true,
    },
  });

  // 4. Scrubbed manifesto words (opacity 0.16 -> 1)
  const manifesto = document.getElementById("manifesto-text");
  if (manifesto) {
    const words = manifesto.textContent.trim().split(/\s+/);
    manifesto.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(" ");
    gsap.to("#manifesto-text .word", {
      opacity: 1,
      stagger: 0.04,
      ease: "none",
      scrollTrigger: {
        trigger: manifesto,
        start: "top 82%",
        end: "bottom 42%",
        scrub: true,
      },
    });
  }

  // 5. Proof counters
  document.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = Number(el.dataset.countTo || 0);
    const suffix = el.dataset.countSuffix || "";
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          v: target,
          duration: 0.72,
          ease: "expo.out",
          onUpdate: () => {
            const next = `${Math.round(obj.v)}${suffix}`;
            if (el.textContent !== next) el.textContent = next;
          },
        });
      },
    });
  });

  // 6. Services 4-layer parallax (outer .parallax-slot owns scroll yPercent, inner .parallax-layer owns pointer)
  document.querySelectorAll("[data-parallax-stage]").forEach((stage) => {
    const slots = stage.querySelectorAll(".parallax-slot");
    const layers = stage.querySelectorAll(".parallax-layer");
    slots.forEach((slot) => {
      const depth = Number(slot.dataset.depth || 0.2);
      gsap.fromTo(
        slot,
        { yPercent: -depth * 14 },
        {
          yPercent: depth * 14,
          ease: "none",
          scrollTrigger: {
            trigger: stage,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    });

    if (!state.isTouch) {
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((layer) => {
          const d = Number(layer.dataset.depth || 0.2);
          layer.style.transform = `translate3d(${(nx * d * 40).toFixed(1)}px, ${(ny * d * 26).toFixed(1)}px, 0)`;
        });
      });
      stage.addEventListener("pointerleave", () => {
        layers.forEach((layer) => {
          layer.style.transform = "";
        });
      });
    }
  });

  // 7. Process SVG line-draw + node illumination
  const processLine = document.getElementById("process-line");
  const processSteps = document.querySelectorAll("[data-process-step]");
  if (processLine) {
    const len = processLine.getTotalLength();
    processLine.style.strokeDasharray = `${len}`;
    processLine.style.strokeDashoffset = `${len}`;
    ScrollTrigger.create({
      trigger: "#process",
      start: "top 68%",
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

  // 8. Selected Work clip-path reveals + inner parallax
  document.querySelectorAll("[data-clip-reveal]").forEach((box) => {
    gsap.fromTo(
      box,
      { clipPath: "inset(14% 0% 14% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: box, start: "top 82%", once: true },
      }
    );
    const img = box.querySelector("img");
    if (img) {
      gsap.fromTo(
        img,
        { yPercent: -8 },
        {
          yPercent: 8,
          ease: "none",
          scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: true },
        }
      );
    }
  });

  ScrollTrigger.refresh();
}

renderDynamicSections();
initShared();
runLoaderAndScene().then(() => {
  initHomeScroll();
});
