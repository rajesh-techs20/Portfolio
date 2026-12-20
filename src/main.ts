import { illuminate } from "./light";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const $ = <T extends HTMLElement = HTMLElement>(
  sel: string,
  root: ParentNode = document,
) => root.querySelector<T>(sel)!;
const all = <T extends HTMLElement = HTMLElement>(
  sel: string,
  root: ParentNode = document,
) => [...root.querySelectorAll<T>(sel)];
const header = $("header"),
  menu = $("button.menu");
function toggleMenu(open: boolean) {
  header.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation",
  );
  if (open) $("nav a").focus({ preventScroll: true });
}
menu.onclick = () => toggleMenu(!header.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (
    !(e.target as Element).closest(".menu") &&
    header.classList.contains("open")
  )
    toggleMenu(false);
});
header.addEventListener("focusout", (e) => {
  if (!header.contains(e.relatedTarget as Node) && e.relatedTarget)
    toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && header.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
window.addEventListener("resize", () => {
  if (!menu.offsetWidth) toggleMenu(false);
});
const sections = all("main section,footer");
const nav = all("nav a,header .outline");
function track() {
  header.classList.toggle("scrolled", scrollY > 32);
  let current = "home";
  for (const el of sections)
    if (el.getBoundingClientRect().top < innerHeight * 0.42) current = el.id;
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3)
    current = "contact";
  for (const link of nav) {
    if (link.getAttribute("href") === "#" + current) {
      if (!link.hasAttribute("aria-current"))
        link.setAttribute("aria-current", "location");
    } else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", track, { passive: true });
window.addEventListener("resize", track);
track();

const dialog = $<HTMLDialogElement>("dialog");
all(".links button").forEach(
  (btn, i) =>
    (btn.onclick = () => {
      $("#dialog-title").textContent = $(
        "h3",
        btn.closest("article")!,
      ).textContent;
      all("img", dialog).forEach((img, n) => (img.hidden = i !== n));
      dialog.showModal();
    }),
);
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
let timer = 0;
$(".email button").onclick = async () => {
  const status = $(".email [role=status]");
  try {
    await navigator.clipboard.writeText($(".email a").textContent!.trim());
    status.textContent = "Email copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($(".email a"));
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    status.textContent = "Email selected for copying";
  }
  clearTimeout(timer);
  timer = window.setTimeout(() => (status.textContent = ""), 3000);
};
illuminate($<HTMLCanvasElement>(".atmosphere"));
const posters = import.meta.glob("./art/models/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;
const titles: Record<string, string[]> = {
  loop: ["Folded gold knot", "Silver infinity ribbon", "Bronze wave"],
  venture: [
    "Globe with illustrative connections from Bengaluru",
    "Stack of interlocking metallic planes",
  ],
  project: [
    "Sculpted iris in silver and gold",
    "Architectural study of a two-storey house",
  ],
};
const motion = $<HTMLButtonElement>(".motion");
let paused = false;
motion.onclick = () => {
  paused = !paused;
  motion.title = paused ? "Resume 3D motion" : "Pause 3D motion";
  motion.setAttribute("aria-label", motion.title);
  $("path", motion).setAttribute(
    "d",
    paused ? "M6 4v12l9-6Z" : "M7 5v10m6-10v10",
  );
  document.body.classList.toggle("paused", paused);
  window.dispatchEvent(new Event("motionchange"));
};
function gallery(stage: HTMLElement) {
  const type = stage.dataset.art!,
    hero = type === "loop";
  const el = $(".model", stage);
  const host = stage.closest("section")!;
  const slides = all("article", host);
  const count = titles[type].length;
  const tools = hero
    ? $(".art-tools", host)
    : ($(".art-tools", document.querySelector("#home")!).cloneNode(
        true,
      ) as HTMLElement);
  if (!hero) {
    $(".feature-copy", host).append(tools);
    const caption = $(".count", tools);
    caption.replaceChildren("Next", document.createElement("span"));
    $(".prev", tools).setAttribute(
      "aria-label",
      type === "venture" ? "Previous venture" : "Previous project",
    );
    $(".next", tools).setAttribute(
      "aria-label",
      type === "venture" ? "Next venture" : "Next project",
    );
  }
  let index = 0,
    controller: ReturnType<typeof import("./stage").mount> | undefined;
  let near = false,
    failed = false;
  function poster() {
    el.style.backgroundImage =
      'url("' + posters["./art/models/" + type + index + ".webp"] + '")';
    el.setAttribute(
      "aria-label",
      titles[type][index] +
        (controller ? ". Drag or use arrow keys to rotate" : ""),
    );
  }
  function stop() {
    controller?.dispose();
    controller = undefined;
    if (hero) motion.hidden = true;
    for (const key of [
      "tabindex",
      "aria-valuemin",
      "aria-valuemax",
      "aria-valuenow",
    ])
      el.removeAttribute(key);
    el.setAttribute("role", "img");
    poster();
  }
  function unavailable() {
    failed = true;
    stop();
  }
  async function load() {
    if (reduced.matches || !near || controller || failed) return;
    try {
      const { mount } = await import("./stage");
      if (!near || reduced.matches || controller || failed) return;
      controller = mount(el, type, index, unavailable);
      controller.pause(paused);
      if (hero) motion.hidden = false;
      el.setAttribute("role", "slider");
      el.setAttribute("aria-valuemin", "-180");
      el.setAttribute("aria-valuemax", "180");
      el.tabIndex = 0;
      poster();
    } catch {
      unavailable();
    }
  }
  const watch = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      if (near) void load();
    },
    { rootMargin: "240px" },
  );
  watch.observe(el);
  window.addEventListener("motionchange", () => controller?.pause(paused));
  reduced.addEventListener("change", () =>
    reduced.matches ? stop() : void load(),
  );
  function display(next: number, animate = true) {
    index = (next + count) % count;
    $(".count span", tools).textContent = hero
      ? "0" + (index + 1)
      : $("h3", slides[(index + 1) % count]).textContent!.replace(/\.$/, "");
    tools.style.setProperty("--portion", (100 * (index + 1)) / count + "%");
    slides.forEach((s, i) => {
      s.hidden = i !== index;
      if (!s.hidden && animate && !reduced.matches)
        gsap.fromTo(
          s,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.52,
            overwrite: true,
            ease: "power2.out",
          },
        );
    });
    poster();
    controller?.set(index);
    if (animate && !hero) {
      ScrollTrigger.refresh();
      if (host.getBoundingClientRect().top < -110 && innerWidth < 1025)
        host.scrollIntoView({ block: "start" });
    }
  }
  el.setAttribute("role", "img");
  display(0, false);
  $(".prev", tools).onclick = () => display(index - 1);
  $(".next", tools).onclick = () => display(index + 1);
}
all(".stage").forEach(gallery);

const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from(".intro > *", {
    y: 18,
    duration: 0.78,
    opacity: 0,
    ease: "power3.out",
    stagger: 0.065,
    delay: 0.28,
    clearProps: "transform,opacity",
  });
  gsap.to(".intro", {
    yPercent: -13,
    ease: "none",
    scrollTrigger: {
      trigger: "#home",
      start: "top top",
      end: "bottom top",
      scrub: true,
    },
  });
  for (const section of all(".chapter")) {
    const pieces = all(
      ".label,.job>div,.reflection,.bio figure,.story h2,.feature-copy .slides,footer h2,.social",
      section,
    );
    for (const piece of pieces)
      gsap.from(piece, {
        y: 32,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        scrollTrigger: { trigger: piece, start: "top 96%", once: true },
        clearProps: "transform,opacity",
      });
  }
  gsap.from(".path li", {
    "--draw": 0,
    opacity: 0.42,
    duration: 1,
    stagger: 0.6,
    scrollTrigger: {
      trigger: ".path",
      start: "top 90%",
      end: "bottom 60%",
      scrub: 0.4,
    },
  });
});
document.fonts.ready.then(() => ScrollTrigger.refresh());
$("details").addEventListener("toggle", () => ScrollTrigger.refresh());
