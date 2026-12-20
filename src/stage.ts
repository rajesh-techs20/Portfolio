import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  Mesh,
  Material,
  BufferGeometry,
  MathUtils,
} from "three";
import { sculpture } from "./metal";
import { objectFor } from "./objects";

function release(group: Group) {
  const materials = new Set<Material>(),
    geometries = new Set<BufferGeometry>();
  group.traverse((child) => {
    const mesh = child as Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) materials.add(mesh.material as Material);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  group.clear();
}
const clamp = MathUtils.clamp;
export function mount(
  el: HTMLElement,
  type: string,
  index: number,
  onLost: () => void,
) {
  const small = innerWidth < 800 || navigator.hardwareConcurrency <= 4;
  const hero = type === "loop";
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) throw new Error("No WebGL 2");
  const renderer = new WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const scene = new Scene(),
    view = new PerspectiveCamera(35, 1, 0.1, 80),
    pivot = new Group();
  scene.add(pivot);
  el.append(canvas);
  canvas.setAttribute("aria-hidden", "true");
  canvas.addEventListener("webglcontextlost", onLost);
  let model: Mesh | Group,
    visible = false,
    raf = 0,
    stamp = 0,
    age = 0,
    elapsed = 0,
    scroll = 0;
  let x = 0,
    y = 0,
    drag = 0,
    origin = 0,
    angle = 0,
    destination = 0,
    active = false;
  let ratio = Math.min(small ? 1.65 : 1.6, Math.max(1.3, devicePixelRatio));
  let slow = 0,
    width = 1,
    height = 1;
  function resize() {
    width = el.clientWidth;
    height = el.clientHeight;
    if (!height || !width) return;
    renderer.setPixelRatio(
      Math.min(ratio, Math.sqrt(1550000 / (width * height))),
    );
    renderer.setSize(width, height, false);
    view.aspect = width / height;
    view.updateProjectionMatrix();
    position();
    if (paused) start();
  }
  function position() {
    const rect = el.getBoundingClientRect();
    scroll = hero
      ? clamp(window.scrollY / innerHeight, 0, 1)
      : clamp(
          (innerHeight * 0.5 - rect.top - height * 0.5) / innerHeight,
          -1,
          1,
        );
  }
  function set(i: number) {
    release(pivot);
    index = i;
    model = hero ? sculpture(i, small) : objectFor(type, i, small);
    if (hero) model.rotation.set(0.35, 0.3, i === 1 ? -0.22 : 0.3);
    pivot.add(model);
    age = 0;
    angle = destination = 0;
    if (paused) start();
    el.setAttribute("aria-valuenow", "0");
  }
  let paused = false;
  function tick(now: number) {
    if (!visible || document.hidden) return;
    if (!paused) raf = requestAnimationFrame(tick);
    const gap = now - stamp;
    if (gap < (small ? 30 : 15)) return;
    stamp = now;
    const dt = Math.min(0.06, gap * 0.001);
    if (gap > 51 && age > 0.4 && ratio > 0.9) {
      if (++slow > 10) {
        ratio = Math.max(0.88, ratio * 0.82);
        resize();
        slow = 0;
      }
    } else slow = Math.max(0, slow - 0.3);
    if (!paused) {
      age += dt;
      elapsed += dt;
    } else age = 2;
    const entry = Math.pow(Math.max(0, 1 - age / 1.1), 3);
    angle = paused ? destination : MathUtils.damp(angle, destination, 12, dt);
    pivot.rotation.y =
      angle +
      Math.sin(elapsed * 0.32) * 0.17 +
      (hero ? 0.86 : 0.67) * scroll -
      entry * 0.55;
    pivot.rotation.x = Math.sin(elapsed * 0.25) * 0.115 + 0.21 * scroll;
    pivot.rotation.z = Math.sin(elapsed * 0.22) * 0.11 - scroll * 0.29;
    pivot.position.y = Math.sin(elapsed * 0.86) * 0.062;
    model.userData.move?.(elapsed);
    view.position.x = MathUtils.damp(view.position.x, x * 0.8 + scroll, 5, dt);
    view.position.y = MathUtils.damp(
      view.position.y,
      y * 0.78 + scroll * 1.7,
      5,
      dt,
    );
    view.position.z =
      ((hero ? 14.45 : 13.25) + entry * 2.5 + (hero ? -0.85 : 1.4) * scroll) /
      Math.min(1, view.aspect);
    view.lookAt(0, 0, 0);
    renderer.render(scene, view);
    el.classList.add("rendered");
  }
  function start() {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) {
      position();
      stamp = performance.now() - 40;
      raf = requestAnimationFrame(tick);
    }
  }
  const obs = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  const sizeObserver = new ResizeObserver(resize);
  const events = new AbortController(),
    signal = events.signal;
  function announce() {
    if (paused) start();
    el.setAttribute(
      "aria-valuenow",
      String(
        Math.round(
          MathUtils.euclideanModulo((destination * 180) / Math.PI + 180, 360) -
            180,
        ),
      ),
    );
  }
  el.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      active = true;
      drag = e.clientX;
      origin = destination;
    },
    { signal },
  );
  el.addEventListener(
    "pointermove",
    (e) => {
      if (!e.isPrimary) return;
      if (active) {
        destination = origin + ((e.clientX - drag) * 6) / width;
        announce();
      }
      const r = el.getBoundingClientRect();
      x = ((e.clientX - r.left) / width) * 2 - 1;
      y = 1 - ((e.clientY - r.top) / height) * 2;
    },
    { signal },
  );
  el.addEventListener(
    "lostpointercapture",
    () => {
      active = false;
      x = y = 0;
    },
    { signal },
  );
  el.addEventListener(
    "pointerleave",
    () => {
      x = y = 0;
    },
    { signal },
  );
  el.addEventListener(
    "keydown",
    (e) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowDown",
          "ArrowUp",
          "Home",
          "End",
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (e.key === "Home" || e.key === "End")
          destination = e.key === "Home" ? -Math.PI : Math.PI - 0.0001;
        else
          destination +=
            ((["ArrowLeft", "ArrowDown"].includes(e.key) ? -1 : 1) * Math.PI) /
            12;
        announce();
      }
    },
    { signal },
  );
  window.addEventListener("scroll", position, { passive: true, signal });
  document.addEventListener("visibilitychange", start, { signal });
  function dispose() {
    events.abort();
    cancelAnimationFrame(raf);
    obs.disconnect();
    sizeObserver.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost);
    release(pivot);
    renderer.dispose();
    canvas.remove();
    el.classList.remove("rendered");
  }
  try {
    set(index);
    resize();
    sizeObserver.observe(el);
    obs.observe(el);
  } catch (e) {
    dispose();
    throw e;
  }
  return {
    set,
    dispose,
    pause(value: boolean) {
      paused = value;
      start();
    },
  };
}
