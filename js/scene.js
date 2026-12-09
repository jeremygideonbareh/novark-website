/**
 * novark — Three.js 3D Scroll Story Scene
 * Procedural extrusion of the exact novark peak + dot SVG geometry.
 * Reads window.NOVARK_P every frame; zero GSAP tweens ever touch 3D objects.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function makeEtchedFacetTexture(num, title, subtitle) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle architectural border
  ctx.strokeStyle = "rgba(17, 17, 16, 0.16)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

  // Accent index dot + number
  ctx.fillStyle = "#D94326";
  ctx.beginPath();
  ctx.arc(54, 68, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#57554F";
  ctx.font = "600 26px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(num, 80, 77);

  // Crisp title
  ctx.fillStyle = "#111110";
  ctx.font = "700 54px 'Outfit', sans-serif";
  ctx.fillText(title, 44, 176);

  ctx.fillStyle = "#57554F";
  ctx.font = "500 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(subtitle, 44, 224);

  // Minimal geometric grid illustration inside card
  ctx.strokeStyle = "#111110";
  ctx.lineWidth = 3;
  ctx.strokeRect(44, 290, c.width - 88, 280);
  ctx.strokeStyle = "rgba(17, 17, 16, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(44, 380);
  ctx.lineTo(c.width - 44, 380);
  ctx.moveTo(200, 290);
  ctx.lineTo(200, 570);
  ctx.stroke();

  // Mini novark peak mark bottom-right
  ctx.fillStyle = "#111110";
  ctx.beginPath();
  ctx.moveTo(370, 540);
  ctx.lineTo(382, 540);
  ctx.lineTo(404, 496);
  ctx.lineTo(404, 476);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(403, 476);
  ctx.lineTo(403, 496);
  ctx.lineTo(426, 540);
  ctx.lineTo(438, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#D94326";
  ctx.beginPath();
  ctx.arc(404, 526, 6.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeContactShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, "rgba(17, 17, 16, 0.24)");
  g.addColorStop(0.5, "rgba(17, 17, 16, 0.08)");
  g.addColorStop(1, "rgba(17, 17, 16, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function applyBrushedGrain(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObjP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjP = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vObjP;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float grain = n3(vObjP * 32.0) * 0.65 + n3(vObjP * 76.0) * 0.35;
diffuseColor.rgb *= 0.86 + 0.24 * grain;`
      );
  };
}

function extrudeFromSvgPoints(pts, scale = 0.024, depth = 0.30) {
  const shape = new THREE.Shape();
  pts.forEach(([px, py], i) => {
    const x = (px - 443.0) * scale;
    const y = (130.0 - py) * scale; // Flip SVG Y up
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.014,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

export async function initScene(P) {
  const canvas = document.getElementById("stage");
  const poster = document.getElementById("scene-poster");
  if (!canvas) return;

  const isTouch = document.documentElement.classList.contains("touch");
  let vw = window.innerWidth;
  let vh = window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isTouch,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1 : 1.5));
  renderer.setSize(vw, vh, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, vw / vh, 0.1, 40);
  camera.position.set(0, 0.12, 6.2);

  if (!isTouch) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();
  }

  // Painterly three-point studio lighting
  const hemi = new THREE.HemisphereLight(0xfaf9f6, 0x3b3832, isTouch ? 1.35 : 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4e4, isTouch ? 2.4 : 2.1);
  keyLight.position.set(3.2, 4.4, 4.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9e6ff, 1.35);
  rimLight.position.set(-3.6, 2.0, -2.5);
  scene.add(rimLight);

  const bounceLight = new THREE.DirectionalLight(0xf3f2ee, 0.95);
  bounceLight.position.set(-1.8, -1.2, 4.4);
  scene.add(bounceLight);

  const root = new THREE.Group();
  scene.add(root);

  // Materials
  const peakMat = isTouch
    ? new THREE.MeshStandardMaterial({
        color: 0x333330,
        metalness: 0.34,
        roughness: 0.42,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x262624,
        metalness: 0.74,
        roughness: 0.28,
        clearcoat: 0.35,
        clearcoatRoughness: 0.24,
      });
  applyBrushedGrain(peakMat);

  const dotMat = new THREE.MeshStandardMaterial({
    color: 0xd94326,
    metalness: 0.28,
    roughness: 0.24,
    emissive: 0x3a0c04,
    emissiveIntensity: 0.35,
  });

  // Exact SVG polygons from NovarkLogoScene.tsx (tapered apex vertices so bevels meet flush)
  const scale = 0.025;
  const peakLeft = new THREE.Mesh(
    extrudeFromSvgPoints(
      [
        [397, 176],
        [412, 176],
        [441.5, 114],
        [441.5, 85.8],
      ],
      scale,
      0.32
    ),
    peakMat
  );
  peakLeft.name = "Peak_Left";

  const peakRight = new THREE.Mesh(
    extrudeFromSvgPoints(
      [
        [444.5, 85.8],
        [444.5, 114],
        [474, 176],
        [489, 176],
      ],
      scale,
      0.32
    ),
    peakMat
  );
  peakRight.name = "Peak_Right";

  const dotGeo = new THREE.SphereGeometry(9.5 * scale, isTouch ? 24 : 36, isTouch ? 18 : 28);
  dotGeo.scale(1, 1, 0.86);
  const peakDot = new THREE.Mesh(dotGeo, dotMat);
  peakDot.name = "Peak_Dot";
  const dotHomeY = (130.0 - 158.0) * scale;
  peakDot.position.set(0, dotHomeY, 0);

  root.add(peakLeft, peakRight, peakDot);

  // 3 Service Monolith Facets — phased so subtracting orbitSpin aligns each service front-center (+pi/2)
  const facetDefs = [
    { name: "Facet_Websites", badgeId: "badge-websites", num: "01", title: "Websites", sub: "Clarity & Speed", phase: Math.PI * 0.5 },
    { name: "Facet_Chatbots", badgeId: "badge-chatbots", num: "02", title: "AI Chatbots", sub: "24/7 Booking", phase: Math.PI * 0.5 + (Math.PI * 2) / 3 },
    { name: "Facet_Stores", badgeId: "badge-stores", num: "03", title: "Online Stores", sub: "Local Commerce", phase: Math.PI * 0.5 + (Math.PI * 4) / 3 },
  ];

  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x161615, roughness: 0.35, metalness: 0.7 });
  const facets = facetDefs.map((def) => {
    const tex = makeEtchedFacetTexture(def.num, def.title, def.sub);
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.08 });
    const geo = new THREE.BoxGeometry(0.84, 1.12, 0.07);
    const mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
    mesh.name = def.name;
    mesh.scale.setScalar(0.001);
    mesh.visible = false;
    root.add(mesh);
    return {
      ...def,
      mesh,
      el: document.getElementById(def.badgeId),
      lastLayer: "back",
    };
  });

  // Soft contact shadow plane
  const shadowGeo = new THREE.PlaneGeometry(3.4, 3.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.set(0, -1.52, 0);
  root.add(shadowPlane);

  // Pointer parallax (desktop fine pointer only)
  const ptr = { tx: 0, ty: 0, x: 0, y: 0 };
  if (!isTouch) {
    window.addEventListener(
      "pointermove",
      (e) => {
        ptr.tx = (e.clientX / vw - 0.5) * 2;
        ptr.ty = (e.clientY / vh - 0.5) * 2;
      },
      { passive: true }
    );
  }

  // Resize listener (ignores mobile address bar height changes < 160px)
  let lastW = vw;
  let lastH = vh;
  window.addEventListener(
    "resize",
    () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      if (isTouch && nw === lastW && Math.abs(nh - lastH) < 160) return;
      lastW = nw;
      lastH = nh;
      vw = nw;
      vh = nh;
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1 : 1.5));
      renderer.setSize(vw, vh, false);
    },
    { passive: true }
  );

  // Pre-compile shaders before declaring ready
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    // Fallback if compileAsync unsupported
    renderer.compile(scene, camera);
  }
  canvas.classList.add("is-ready");
  if (poster) poster.classList.add("is-hidden");

  // Badge layers
  const backLayer = document.getElementById("badges-back");
  const frontLayer = document.getElementById("badges-front");
  const projVec = new THREE.Vector3();

  // Damped display state
  const disp = { hero: 0, turn: 0, open: 0, reform: 0, exit: 0, canvasOp: 1 };
  const clock = new THREE.Clock();

  function hideAllBadges() {
    facets.forEach((f) => {
      if (f.el && f.el.style.opacity !== "0") f.el.style.opacity = "0";
    });
  }

  function renderFrame() {
    requestAnimationFrame(renderFrame);
    if (document.documentElement.classList.contains("motion-off")) return;

    const t = clock.getElapsedTime();
    disp.hero += (P.hero - disp.hero) * 0.14;
    disp.turn += (P.turn - disp.turn) * 0.14;
    disp.open += (P.open - disp.open) * 0.14;
    disp.reform += (P.reform - disp.reform) * 0.14;
    const exitLerp = P.exit >= 0.98 ? 0.48 : 0.18;
    disp.exit += (P.exit - disp.exit) * exitLerp;

    // Auto-pause WebGL rendering once cleanly exited past 3D chapters or jumped below
    if (canvas.dataset.forceHide === "1" || (disp.exit > 0.85 && P.exit > 0.95)) {
      if (canvas.style.opacity !== "0") canvas.style.opacity = "0";
      hideAllBadges();
      return;
    }

    ptr.x += (ptr.tx - ptr.x) * 0.08;
    ptr.y += (ptr.ty - ptr.y) * 0.08;

    const isNarrow = vw < 880;
    const heroX = isNarrow ? 0.0 : 1.38;
    const heroY = isNarrow ? -0.84 : 0.05;
    const heroScale = isNarrow ? 0.45 : 1.02;

    // 1. Root placement across Hero -> Turn -> Open -> Reform -> Exit
    const toCenter = smooth(0.0, 0.35, disp.turn);
    const openAmt = smooth(0.0, 0.28, disp.open) * (1 - smooth(0.05, 0.5, disp.reform));
    const exitMove = smooth(0.12, 0.72, disp.exit);

    root.position.x = THREE.MathUtils.lerp(heroX, 0.0, toCenter) + ptr.x * 0.14;
    root.position.y =
      THREE.MathUtils.lerp(heroY, 0.08, toCenter) +
      openAmt * (isNarrow ? 0.18 : 0.28) +
      Math.sin(t * 1.15) * 0.04 +
      exitMove * 2.5 -
      ptr.y * 0.08;
    root.position.z = exitMove * -1.4;

    const baseScale = THREE.MathUtils.lerp(heroScale, isNarrow ? 0.70 : 0.96, toCenter);
    root.scale.setScalar(baseScale * (1 - openAmt * 0.12) * (1 - exitMove * 0.28));

    // Full 210 deg (3.66 rad) sculptural turn during #story-turn, easing cleanly back to 0 as #story-open begins
    const turnAngle = disp.turn * 3.665 * (1 - smooth(0.0, 0.22, disp.open));
    root.rotation.y =
      Math.sin(t * 0.55) * 0.12 +
      turnAngle +
      ptr.x * 0.22;
    root.rotation.x = 0.08 + Math.cos(t * 0.45) * 0.04 + Math.sin(disp.turn * Math.PI) * 0.16 - ptr.y * 0.14;
    root.rotation.z = Math.sin(disp.reform * Math.PI) * -0.06;

    // 2. Peak legs glide outward diagonally in #story-open, snap cleanly back in #story-reform
    const spread = openAmt * (isNarrow ? 0.68 : 1.08);
    peakLeft.position.set(-spread, -spread * 0.12, 0);
    peakLeft.rotation.z = -openAmt * 0.08;
    peakRight.position.set(spread, -spread * 0.12, 0);
    peakRight.rotation.z = openAmt * 0.08;

    // Dot rises slightly during turn & hovers as hub during open
    peakDot.position.y = dotHomeY + smooth(0.15, 0.85, disp.turn) * 0.16 + openAmt * 0.32;
    peakDot.position.z = openAmt * 0.16;
    peakDot.scale.setScalar(1 + openAmt * 0.15);

    // 3. Service monolith facets unfold & orbit (each service aligns front-center with its HUD slice)
    const orbitSpin = smooth(0.08, 0.92, disp.open) * ((Math.PI * 4) / 3);
    const orbitRadius = isNarrow ? 1.02 : 1.92;
    const inOpen = P.open > 0.001 || disp.open > 0.02;
    const facetScale = inOpen
      ? (0.42 + 0.58 * smooth(0.0, 0.22, disp.open)) * (1 - smooth(0.0, 0.35, disp.reform))
      : 0;

    root.updateMatrixWorld(true);

    facets.forEach((f, idx) => {
      if (facetScale > 0.02) {
        f.mesh.visible = true;
        const angle = f.phase - orbitSpin;
        const fx = Math.cos(angle) * orbitRadius;
        const fz = Math.sin(angle) * orbitRadius * 0.72;
        const fy = 0.06 + Math.sin(angle * 1.2 + idx) * 0.10;
        f.mesh.position.set(fx, fy, fz);
        f.mesh.scale.setScalar(facetScale * (isNarrow ? 0.64 : 0.88));
        f.mesh.rotation.y = Math.cos(angle) * -0.28;
        f.mesh.rotation.x = Math.sin(t * 0.8 + idx) * 0.04;

        // Dual-layer depth badge projection — keep safely clear of .corner-tl HUD and hide occluded mobile back labels
        if (f.el && backLayer && frontLayer) {
          projVec.set(fx * 1.14, fy + 0.92, fz);
          f.mesh.parent.localToWorld(projVec);
          projVec.project(camera);
          const inFront = Math.sin(angle) > 0.12;
          const sx = clamp((projVec.x * 0.5 + 0.5) * vw, 110, vw - 110);
          const minSy = isNarrow ? 185 : 210;
          const sy = clamp((-projVec.y * 0.5 + 0.5) * vh + (inFront ? -8 : 18), minSy, vh - 120);
          const targetLayer = inFront ? "front" : "back";
          if (f.lastLayer !== targetLayer) {
            (inFront ? frontLayer : backLayer).appendChild(f.el);
            f.lastLayer = targetLayer;
          }
          const depthOpacity = inFront ? 1.0 : (isNarrow ? 0.0 : 0.35);
          const badgeOp = facetScale * (1 - smooth(0.88, 1.0, disp.open)) * depthOpacity;
          f.el.style.opacity = badgeOp.toFixed(2);
          f.el.style.transform = `translate3d(${(sx - 64).toFixed(1)}px, ${(sy - 18).toFixed(1)}px, 0)`;
        }
      } else {
        f.mesh.visible = false;
        if (f.el && f.el.style.opacity !== "0") {
          f.el.style.opacity = "0";
        }
      }
    });

    // Contact shadow softens as facets orbit or mark exits
    shadowPlane.material.opacity = 0.65 * (1 - exitMove) * (1 - openAmt * 0.35);

    // Smooth canvas crossfade on exit (reaches 0 cleanly before #clients enters)
    const targetOp = 1 - smooth(0.08, 0.58, disp.exit);
    disp.canvasOp += (targetOp - disp.canvasOp) * 0.22;
    canvas.style.opacity = disp.canvasOp.toFixed(3);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(renderFrame);
}
