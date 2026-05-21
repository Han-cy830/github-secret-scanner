import { readFileSync, statSync } from "node:fs";
import { relative } from "node:path";
import { glob } from "glob";
import type { SecretMatch, SecretRule } from "../types.js";

const SKIP_PATTERNS = [
  "node_modules/**",
  ".git/**",
  "dist/**",
  "build/**",
  "*.min.js",
  "*.min.css",
  "*.bundle.*",
  "*.map",
  "*.png",
  "*.jpg",
  "*.jpeg",
  "*.gif",
  "*.ico",
  "*.svg",
  "*.woff",
  "*.woff2",
  "*.ttf",
  "*.eot",
  "*.pyc",
  "__pycache__/**",
  "*.o",
  "*.a",
  "*.so",
  "*.so.*",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
];

const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".webp",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".mp3", ".mp4", ".avi", ".mov",
  ".zip", ".tar", ".gz", ".rar", ".7z",
  ".pdf", ".doc", ".docx", ".xls", ".xlsx",
  ".exe", ".dll", ".so", ".dylib",
  ".o", ".a", ".pyc",
]);

function isBinaryFile(filePath: string): boolean {
  const ext = "." + filePath.split(".").pop()?.toLowerCase();
  return BINARY_EXTENSIONS.has(ext);
}

function maskSecret(value: string): string {
  if (value.length <= 8) return "****";
  return value.slice(0, 4) + "..." + value.slice(-4);
}

export async function scanFiles(
  rootDir: string,
  rules: SecretRule[]
): Promise<{ matches: SecretMatch[]; filesScanned: number }> {
  const files = await glob("**/*", {
    cwd: rootDir,
    ignore: SKIP_PATTERNS,
    nodir: true,
    dot: true,
  });

  const matches: SecretMatch[] = [];
  let filesScanned = 0;

  for (const file of files) {
    const fullPath = `${rootDir}/${file}`;

    if (isBinaryFile(file)) continue;

    let content: string;
    try {
      content = readFileSync(fullPath, "utf-8");
    } catch {
      continue;
    }

    filesScanned++;
    const lines = content.split("\n");

    for (const rule of rules) {
      const regex = new RegExp(rule.pattern.source, rule.pattern.flags);

      for (let lineNum = 0; lineNum < lines.length; lineNum++) {
        const line = lines[lineNum];
        let match: RegExpExecArray | null;

        regex.lastIndex = 0;
        while ((match = regex.exec(line)) !== null) {
          const value = match[0];

          // Skip likely false positives in comments
          if (
            line.trimStart().startsWith("//") ||
            line.trimStart().startsWith("#") ||
            line.trimStart().startsWith("*")
          ) {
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
          }

          matches.push({
            rule,
            file: relative(rootDir, fullPath),
            line: lineNum + 1,
            column: match.index + 1,
            match: value,
            masked: maskSecret(value),
          });
        }
      }
    }
  }

  return { matches, filesScanned };
}
