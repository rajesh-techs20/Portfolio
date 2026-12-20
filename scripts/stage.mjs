// Main-branch Pages serves the same version as dist/. Only replace generated output.
import { rm, cp, copyFile, writeFile } from "node:fs/promises";
await rm("static", { recursive: true, force: true });
await cp("dist/static", "static", { recursive: true });
await copyFile("dist/index.html", "index.html");
await writeFile(".nojekyll", "");
await writeFile("dist/.nojekyll", "");
await copyFile("dist/preview.jpg", "preview.jpg");
