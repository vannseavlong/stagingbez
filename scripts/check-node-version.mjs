import { pathToFileURL } from "node:url";

// Same range as README: the Firebase SDK needs 24.12+, the SSR function runs Node 24
export const REQUIRED_MAJOR = 24;
export const MIN_MINOR = 12;

export function isSupportedNode(version) {
  const [major, minor] = version.replace(/^v/, "").split(".").map(Number);
  return major === REQUIRED_MAJOR && minor >= MIN_MINOR;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!isSupportedNode(process.version)) {
    console.error(
      `\nDeploy blocked: Node ${process.version} can break SSR.\n` +
        `Use Node ${REQUIRED_MAJOR}.${MIN_MINOR} or newer within Node ${REQUIRED_MAJOR}, then retry:\n\n` +
        `  nvm install && nvm use\n`,
    );
    process.exit(1);
  }
  console.log(`Node ${process.version} OK for deploy`);
}
