/**
 * novark v2 — About Page (Duo Studio /studio recreation)
 * 2.5D WebGL Depth-Displacement Shader (studio.webp + studio-depth.png)
 * + Duo Solid/Ghost va• Motion + Client Roster + Launch Reel controls.
 */
import * as THREE from "three";
import { initShared, state } from "./core.js";
import { CLIENT_ROSTER } from "./data.js";

function renderAboutRoster() {
  const el = document.getElementById("about-client-roster");
  if (!el) return;
  el.innerHTML = CLIENT_ROSTER.map(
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

async function initDepthPortrait() {
  const frame = document.getElementById("depth-stage");
  const canvas = document.getElementById("depth-canvas");
  if (!frame || !canvas || state.motionOff) return;

  const w = frame.clientWidth || 540;
  const h = frame.clientHeight || 720;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.isTouch ? 1 : 1.5));
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const loader = new THREE.TextureLoader();
  const imgUrl = state.isTouch || state.vw < 760 ? "assets/img/about/studio-s.webp" : "assets/img/about/studio.webp";

  let colorTex, depthTex;
  try {
    [colorTex, depthTex] = await Promise.all([
      loader.loadAsync(imgUrl),
      loader.loadAsync("assets/img/about/studio-depth.png"),
    ]);
  } catch {
    return;
  }

  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.minFilter = THREE.LinearFilter;
  depthTex.minFilter = THREE.LinearFilter;

  const uniforms = {
    uColor: { value: colorTex },
    uDepth: { value: depthTex },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uStrength: { value: state.isTouch ? 0.012 : 0.022 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
    fragmentShader: `
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec2 uMouse;
uniform float uStrength;
varying vec2 vUv;
void main() {
  float d = texture2D(uDepth, vUv).r;
  vec2 offset = uMouse * (d - 0.5) * uStrength;
  vec2 uv = clamp(vUv + offset, 0.002, 0.998);
  gl_FragColor = texture2D(uColor, uv);
}`,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };

  if (!state.isTouch) {
    frame.addEventListener("pointermove", (e) => {
      const r = frame.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2.0;
      target.y = -((e.clientY - r.top) / r.height - 0.5) * 2.0;
    });
    frame.addEventListener("pointerleave", () => {
      target.x = 0;
      target.y = 0;
    });
  }

  let scrollShift = 0;
  if (window.ScrollTrigger) {
    window.ScrollTrigger.create({
      trigger: frame,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (s) => { scrollShift = (s.progress - 0.5) * 1.4; },
    });
  }

  let active = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => { active = entries[0]?.isIntersecting ?? true; },
      { threshold: 0.05 }
    ).observe(frame);
  }

  let lastRenderedX = 999;
  let lastRenderedY = 999;
  window.addEventListener("resize", () => {
    const nw = frame.clientWidth;
    const nh = frame.clientHeight;
    if (nw && nh) {
      renderer.setSize(nw, nh, false);
      lastRenderedX = 999;
    }
  });

  function loop() {
    requestAnimationFrame(loop);
    if (!active || document.documentElement.classList.contains("motion-off")) return;
    const ty = target.y + scrollShift * 0.5;
    cur.x += (target.x - cur.x) * 0.1;
    cur.y += (ty - cur.y) * 0.1;
    if (Math.abs(cur.x - lastRenderedX) < 0.0004 && Math.abs(cur.y - lastRenderedY) < 0.0004) return;
    lastRenderedX = cur.x;
    lastRenderedY = cur.y;
    uniforms.uMouse.value.set(cur.x, cur.y);
    renderer.render(scene, camera);
  }
  canvas.style.opacity = "1";
  requestAnimationFrame(loop);
}

function initReelPlayer() {
  const video = document.getElementById("reel-video");
  const playBtn = document.getElementById("reel-play-btn");
  const muteBtn = document.getElementById("reel-mute-btn");
  if (!video) return;

  if (playBtn) {
    playBtn.addEventListener("click", async () => {
      if (video.paused) {
        try {
          await video.play();
          playBtn.textContent = "Pause reel";
        } catch {}
      } else {
        video.pause();
        playBtn.textContent = "Play reel";
      }
    });
  }
  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      video.muted = !video.muted;
      muteBtn.textContent = video.muted ? "Unmute sound" : "Mute sound";
    });
  }

  if ("IntersectionObserver" in window && !state.motionOff) {
    new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        if (visible) {
          video.play().then(() => {
            if (playBtn) playBtn.textContent = "Pause reel";
          }).catch(() => {});
        } else {
          video.pause();
          if (playBtn) playBtn.textContent = "Play reel";
        }
      },
      { threshold: 0.45 }
    ).observe(video);
  }
}

renderAboutRoster();
initShared();
const depthCaption = document.getElementById("depth-caption");
if (depthCaption) {
  if (state.motionOff) depthCaption.textContent = "Architectural studio study · motion paused";
  else if (state.isTouch) depthCaption.textContent = "Interactive studio study · scroll to explore depth";
}
initDepthPortrait();
initReelPlayer();

if (window.gsap && !state.motionOff) {
  window.gsap.from(".about-hero .split-line__inner", {
    yPercent: 115, duration: 0.9, stagger: 0.08, ease: "expo.out", clearProps: "transform",
  });
  if (window.ScrollTrigger) {
    window.gsap.to(".studio-trio__ghost", {
      x: (i) => (i === 0 ? -24 : 24),
      ease: "none",
      scrollTrigger: { trigger: ".studio-centerpiece", start: "top bottom", end: "bottom top", scrub: true },
    });
  }
}
