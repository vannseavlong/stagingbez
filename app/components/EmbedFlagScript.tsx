"use client";

import { useEffect, useState } from "react";

// In-app embed mode (?embed=true) hides the nav/footer via `html[data-embed] .embed-hide`
// (see globals.css). Detected here instead of with useSearchParams so the nav, footer
// and legal pages stay server-rendered.
//
// - First load: the inline script runs before first paint, so nothing flashes, and
//   remembers embed mode on `window` for the rest of the session.
// - Later client mounts (e.g. switching language re-mounts the [lang] root layout,
//   which also resets <html> attributes): render no <script> (React never runs it and
//   warns), and re-apply the remembered flag instead.
const FLAG_SCRIPT = `try{if(new URLSearchParams(location.search).get("embed")==="true"){window.__beasyEmbed=true}if(window.__beasyEmbed)document.documentElement.setAttribute("data-embed","true")}catch(e){}`;

let hydrated = false;

declare global {
  interface Window {
    __beasyEmbed?: boolean;
  }
}

export default function EmbedFlagScript() {
  // true only for the server render and the matching first hydration
  const [renderScript] = useState(() => !hydrated);

  useEffect(() => {
    hydrated = true;
    if (window.__beasyEmbed) {
      document.documentElement.setAttribute("data-embed", "true");
    }
  }, []);

  if (!renderScript) return null;
  return <script dangerouslySetInnerHTML={{ __html: FLAG_SCRIPT }} />;
}
