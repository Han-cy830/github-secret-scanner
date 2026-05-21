import { execSync } from "node:child_process";
import type { SecretMatch, SecretRule } from "../types.js";

function maskSecret(value: string): string {
  if (value.length <= 8) return "****";
  return value.slice(0, 4) + "..." + value.slice(-4);
}

interface GitCommit {
  hash: string;
  date: string;
  author: string;
}

export function scanGitHistory(
  repoDir: string,
  rules: SecretRule[]
): { matches: SecretMatch[]; commitsScanned: number } {
  const matches: SecretMatch[] = [];
  let commitsScanned = 0;

  // Get all commits with patches
  let logOutput: string;
  try {
    logOutput = execSync(
      'git log --all --format="COMMIT %H %ai %an" -p',
      { cwd: repoDir, encoding: "utf-8", maxBuffer: 50 * 1024 * 1024 }
    );
  } catch {
    return { matches: [], commitsScanned: 0 };
  }

  const commits = logOutput.split(/^COMMIT /m).filter(Boolean);

  for (const commitBlock of commits) {
    const headerMatch = commitBlock.match(
      /^([a-f0-9]+) (.+?) (.+?)\n/
    );
    if (!headerMatch) continue;

    const [, hash, date, author] = headerMatch;
    commitsScanned++;

    // Parse file diffs
    const diffBlocks = commitBlock.split(/^diff --git /m).slice(1);

    for (const diffBlock of diffBlocks) {
      const filePathMatch = diffBlock.match(/^a\/(.+?) b\//);
      if (!filePathMatch) continue;
      const filePath = filePathMatch[1];

      // Get added lines only
      const addedLines = diffBlock
        .split("\n")
        .filter((line) => line.startsWith("+") && !line.startsWith("+++"));

      for (const line of addedLines) {
        const content = line.slice(1); // Remove leading +

        for (const rule of rules) {
          const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
          let match: RegExpExecArray | null;

          while ((match = regex.exec(content)) !== null) {
            const value = match[0];

            // Skip common false positives
            if (
              value.includes("example") ||
              value.includes("YOUR_") ||
              value.includes("REPLACE") ||
              value.includes("xxx") ||
              value.includes("dummy") ||
              value.includes("placeholder")
            ) {
              continue;
            }

            matches.push({
              rule,
              file: filePath,
              line: 0,
              column: match.index + 1,
              match: value,
              masked: maskSecret(value),
              commit: hash.slice(0, 7),
              commitDate: date,
              commitAuthor: author,
            });
          }
        }
      }
    }
  }

  return { matches, commitsScanned };
}
