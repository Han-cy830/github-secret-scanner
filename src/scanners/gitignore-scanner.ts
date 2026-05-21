import { existsSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import type { GitignoreIssue, GitignoreResult } from "../types.js";

const RECOMMENDED_PATTERNS = [
  ".env",
  ".env.*",
  "*.env.local",
  "*.env.production",
  "credentials.json",
  "secrets.json",
  "*.key",
  "*.pem",
  "*.p12",
  "*.pfx",
  "id_rsa",
  "id_ed25519",
];

const SENSITIVE_PATTERNS = [
  /\.env/i,
  /secret/i,
  /credential/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /id_rsa/,
  /id_ed25519/,
];

export function scanGitignore(repoDir: string): GitignoreResult {
  const issues: GitignoreIssue[] = [];
  const ignoredPatterns: string[] = [];

  const gitignorePath = `${repoDir}/.gitignore`;

  if (!existsSync(gitignorePath)) {
    issues.push({
      type: "missing_rule",
      suggestion: "创建 .gitignore 文件并添加敏感文件规则",
    });
    return { issues, ignoredPatterns };
  }

  const content = readFileSync(gitignorePath, "utf-8");
  const lines = content.split("\n").map((l) => l.trim());

  // Collect ignored patterns
  for (const line of lines) {
    if (line && !line.startsWith("#")) {
      ignoredPatterns.push(line);
    }
  }

  // Check for missing recommended patterns
  for (const pattern of RECOMMENDED_PATTERNS) {
    const normalizedPattern = pattern.replace("*.", "").replace(".", "\\.");
    const found = lines.some((line) => {
      if (line.startsWith("#")) return false;
      return line.includes(pattern) || line.includes(normalizedPattern);
    });

    if (!found) {
      issues.push({
        type: "missing_rule",
        rule: pattern,
        suggestion: `添加 ${pattern} 到 .gitignore`,
      });
    }
  }

  // Check for sensitive files already tracked by git
  try {
    const trackedFiles = execSync("git ls-files", {
      cwd: repoDir,
      encoding: "utf-8",
    }).split("\n").filter(Boolean);

    for (const file of trackedFiles) {
      for (const pattern of SENSITIVE_PATTERNS) {
        if (pattern.test(file)) {
          issues.push({
            type: "sensitive_file_tracked",
            file,
            suggestion: `运行 git rm --cached ${file} 从跟踪中移除`,
          });
          break;
        }
      }
    }
  } catch {
    // Not a git repo or git not available
  }

  return { issues, ignoredPatterns };
}
