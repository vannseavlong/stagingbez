import { spawnSync } from "node:child_process";

const { stdout = "" } = spawnSync("yarn", ["audit", "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const entries = stdout.split("\n").filter(Boolean).map((line) => JSON.parse(line));
const summary = entries.find((entry) => entry.type === "auditSummary");

// Fail closed: an audit that did not finish is not a pass
if (!summary) {
  console.error("yarn audit returned no summary, retry the job");
  process.exit(1);
}

const critical = new Set(
  entries
    .filter((entry) => entry.type === "auditAdvisory" && entry.data.advisory.severity === "critical")
    .map(({ data }) => `${data.advisory.module_name} ${data.advisory.patched_versions} via ${data.resolution.path}`),
);
const { vulnerabilities } = summary.data;
console.log(`Audit: ${vulnerabilities.critical} critical, ${vulnerabilities.high} high`);

if (vulnerabilities.critical > 0) {
  console.error([...critical].join("\n"));
  process.exit(1);
}
