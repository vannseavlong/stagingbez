import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const PORT = 3917;
const remoteUrl = process.argv[2];
const baseUrl = remoteUrl ?? `http://127.0.0.1:${PORT}`;

const EXPECTED = [
  ["/en", 200],
  ["/en/privacy-policy", 200],
  ["/km/privacy-policy", 200],
  ["/en/term-of-condition?embed=true", 200],
  ["/km/term-of-condition", 200],
  ["/zh/about-us", 200],
  ["/en/contact", 200],
  ["/en/services/office-cleaning", 200],
  ["/en/media-page", 200],
  ["/privacy-policy", 307],
  ["/api/does-not-exist", 404],
];

const status = async (path) => {
  const response = await fetch(baseUrl + path, { redirect: "manual", signal: AbortSignal.timeout(30_000) });
  return response.status;
};

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await status("/robots.txt").catch(() => null)) return;
    await sleep(500);
  }
  throw new Error("Server did not start within 30 seconds");
}

const server = remoteUrl
  ? null
  : spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "inherit" });

let failures = 0;
try {
  if (server) await waitForServer();
  for (const [path, expected] of EXPECTED) {
    const actual = await status(path).catch((error) => error.message);
    if (actual !== expected) failures++;
    console.log(`${actual === expected ? "ok  " : "FAIL"} ${path} -> ${actual} (expected ${expected})`);
  }
} finally {
  server?.kill();
}

if (failures) {
  console.error(`\n${failures} page(s) failed on ${baseUrl}`);
  process.exit(1);
}
