import { writeFileSync } from "node:fs";
import type { Report, SecretMatch, GitignoreIssue, FixAction } from "../types.js";

export function generateJsonReport(
  repository: string,
  mode: string,
  filesScanned: number,
  commitsScanned: number,
  matches: SecretMatch[],
  gitignoreIssues: GitignoreIssue[],
  fixActions: FixAction[],
  outputFile: string
): void {
  const critical = matches.filter((m) => m.rule.severity === "critical").length;
  const high = matches.filter((m) => m.rule.severity === "high").length;
  const medium = matches.filter((m) => m.rule.severity === "medium").length;

  const report: Report = {
    version: "1.0.0",
    scanTime: new Date().toISOString(),
    repository,
    mode,
    summary: {
      filesScanned,
      commitsScanned,
      issuesFound: matches.length + gitignoreIssues.length,
      critical,
      high,
      medium,
      warning: gitignoreIssues.length,
    },
    matches: matches.map((m) => ({
      ...m,
      match: m.masked, // Don't include actual secrets in report
    })),
    gitignoreIssues,
    fixActions,
  };

  writeFileSync(outputFile, JSON.stringify(report, null, 2));
}
