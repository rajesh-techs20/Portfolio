// Run against production files under a simulated GitHub Pages project URL.
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import assert from "node:assert/strict";

const mime = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (!path.startsWith("/Portfolio/")) throw new Error("Wrong base");
    const name = path.slice(11) || "index.html";
    if (
      !/^(static\/[a-z0-9_.\/-]+|index\.html|preview\.jpg)$/i.test(name) ||
      name.includes("..")
    )
      throw new Error("Invalid path");
    const data = await readFile("dist/" + name);
    res.writeHead(200, { "Content-Type": mime[extname(name)] });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/Portfolio/";
const issues = [];
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  async function page(options = {}) {
    const p = await browser.newPage(options);
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.url());
    });
    p.on("console", (m) => {
      if (
        m.type() === "error" ||
        /GL_INVALID|shader error|context lost/i.test(m.text())
      )
        issues.push(m.text());
    });
    return p;
  }
  const layout = await page({ reducedMotion: "reduce" });
  await layout.goto(url);
  await layout.evaluate(() => document.fonts.ready);
  const links = await layout
    .locator("a")
    .evaluateAll((els) => els.map((a) => a.getAttribute("href")));
  for (const link of new Set(links)) {
    if (link.startsWith("#"))
      assert.equal(await layout.locator(link).count(), 1, link);
    else if (link.startsWith("./"))
      assert.equal(
        (await layout.request.get(new URL(link, url).href)).status(),
        200,
        link,
      );
    else assert.match(link, /^(https:\/\/|mailto:)/);
  }
  assert.equal((await layout.request.get(url + "preview.jpg")).status(), 200);
  assert.equal(await layout.locator(".model canvas").count(), 0);
  const sizes = [
    [320, 568],
    [360, 760],
    [375, 812],
    [390, 844],
    [412, 915],
    [430, 932],
    [568, 320],
    [640, 720],
    [760, 920],
    [768, 1024],
    [800, 650],
    [820, 1180],
    [912, 1368],
    [921, 700],
    [1024, 768],
    [1080, 720],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1728, 1117],
    [1920, 1080],
  ];
  for (const [width, height] of sizes) {
    await layout.setViewportSize({ width, height });
    for (let i = 0; i < 2; i++) {
      const errors = await layout.evaluate(() => {
        const result = [];
        if (document.documentElement.scrollWidth > innerWidth)
          result.push("document overflow");
        for (const item of document.querySelectorAll(
          "a,h1,h2,h3,button,p,.art-tools,summary",
        )) {
          const b = item.getBoundingClientRect();
          if (b.width && (b.left < -1 || b.right > innerWidth + 1))
            result.push(item.outerHTML.slice(0, 65));
        }
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        if (r(".actions").bottom > r(".base").top)
          result.push("controls overlap");
        if (r(".brand").right > r(".outline").left)
          result.push("header overlap");
        return result;
      });
      assert.deepEqual(errors, [], width + "px " + errors.join(" "));
      await layout.evaluate(() =>
        document.querySelectorAll(".next").forEach((el) => el.click()),
      );
    }
  }
  console.log(
    "Layout passed at " +
      sizes.length +
      " widths, both venture and project views",
  );
  await layout.setViewportSize({ width: 375, height: 812 });
  for (const id of [
    "experience",
    "ventures",
    "about",
    "projects",
    "vision",
    "home",
  ]) {
    await layout.click(".menu");
    await layout.click('nav [href="#' + id + '"]');
    await layout.waitForURL(url + "#" + id);
    assert.ok(await layout.locator("nav").isHidden());
  }
  await layout.click("header .outline");
  await layout.waitForURL(url + "#contact");
  await layout.click(".sign a");
  for (let i = 0; i < 2; i++) {
    await layout.click("#projects article:visible button");
    await layout.waitForSelector("dialog[open] img:visible");
    await layout.evaluate(() =>
      document.querySelector("dialog img:not([hidden])").decode(),
    );
    await layout.keyboard.press("Escape");
    await layout.click("#projects .next");
  }
  await layout.close();
  const fallback = await page();
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : get.call(this, type, ...args);
    };
  });
  await fallback.goto(url);
  await fallback.click("#home .next");
  await fallback.waitForTimeout(350);
  assert.match(
    await fallback.locator("#home .model").getAttribute("aria-label"),
    /Silver/,
  );
  assert.equal(await fallback.locator(".model canvas").count(), 0);
  await fallback.close();
  console.log(
    "Internal links, menu, project dialogs, reduced motion and WebGL fallback passed",
  );
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ]) {
    const p = await page({
      viewport: { width, height },
      hasTouch: width < 500,
    });
    await p.goto(url);
    await p.waitForSelector("#home .model.rendered");
    const model = p.locator("#home .model");
    await model.press("ArrowRight");
    assert.equal(await model.getAttribute("aria-valuenow"), "15");
    await p.click(".motion");
    if (width === 390) {
      const target = await model.boundingBox();
      const session = await p.context().newCDPSession(p);
      for (const [type, dx] of [
        ["touchStart", 0],
        ["touchMove", 56],
        ["touchMove", 110],
        ["touchEnd", 0],
      ]) {
        await session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            type === "touchEnd"
              ? []
              : [{ x: width / 2 + dx, y: target.y + target.height / 2 }],
        });
      }
      assert.notEqual(await model.getAttribute("aria-valuenow"), "15");
    }
    await p.click("#home .next");
    await p.click("#home .next");
    assert.match(await model.getAttribute("aria-label"), /Bronze/);
    await p.click(".motion");
    await p.click(".actions .fill");
    await p.waitForSelector("#ventures .model.rendered");
    for (const id of ["ventures", "projects"]) {
      await p.evaluate(
        (id) =>
          document.getElementById(id).scrollIntoView({ behavior: "instant" }),
        id,
      );
      await p.waitForSelector("#" + id + " .rendered");
      await p.click("#" + id + " .next");
      await p.waitForTimeout(600);
      assert.equal(await p.locator("#" + id + " article:visible").count(), 1);
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForSelector(".model canvas", { state: "detached" });
    await p.close();
    console.log("WebGL interactions passed at " + width + "px");
  }
  assert.deepEqual(issues, []);
} finally {
  await browser?.close();
  server.close();
}
