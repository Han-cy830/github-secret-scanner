import { existsSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import type { GitignoreIssue, FixAction } from "../types.js";

export function generateGitignoreFixes(
  repoDir: string,
  issues: GitignoreIssue[]
): FixAction[] {
  const actions: FixAction[] = [];

  const missingRules = issues
    .filter((i) => i.type === "missing_rule" && i.rule)
    .map((i) => i.rule!);

  if (missingRules.length > 0) {
    actions.push({
      type: "add_gitignore",
      description: `添加 ${missingRules.length} 条规则到 .gitignore`,
      file: ".gitignore",
      command: missingRules.join("\n"),
    });
  }

  const trackedFiles = issues
    .filter((i) => i.type === "sensitive_file_tracked" && i.file)
    .map((i) => i.file!);

  for (const file of trackedFiles) {
    actions.push({
      type: "git_rm_cached",
      description: `从 Git 跟踪中移除 ${file}（保留本地文件）`,
      file,
      command: `git rm --cached ${file}`,
    });
  }

  return actions;
}

export function applyGitignoreFixes(
  repoDir: string,
  actions: FixAction[],
  dryRun = false
): string[] {
  const results: string[] = [];

  for (const action of actions) {
    if (action.type === "add_gitignore") {
      const gitignorePath = `${repoDir}/.gitignore`;

      if (dryRun) {
        results.push(`[DRY RUN] 将添加到 .gitignore:\n${action.command}`);
        continue;
      }

      // Create backup branch
      try {
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        execSync(`git branch backup/pre-scan-${date}`, {
          cwd: repoDir,
          stdio: "pipe",
        });
        results.push(`✓ 创建备份分支 backup/pre-scan-${date}`);
      } catch {
        // Branch might already exist
      }

      if (existsSync(gitignorePath)) {
        const existing = readFileSync(gitignorePath, "utf-8");
        if (!existing.endsWith("\n")) {
          appendFileSync(gitignorePath, "\n");
        }
        appendFileSync(
          gitignorePath,
          "\n# Environment and secrets (auto-added by github-secret-scanner)\n" +
            action.command +
            "\n"
        );
      } else {
        writeFileSync(
          gitignorePath,
          "# Environment and secrets (auto-added by github-secret-scanner)\n" +
            action.command +
            "\n"
        );
      }
      results.push("✓ 已更新 .gitignore");
    }

    if (action.type === "git_rm_cached" && action.file) {
      if (dryRun) {
        results.push(`[DRY RUN] 将执行: git rm --cached ${action.file}`);
        continue;
      }

      try {
        execSync(`git rm --cached "${action.file}"`, {
          cwd: repoDir,
          stdio: "pipe",
        });
        results.push(`✓ 已从跟踪中移除 ${action.file}`);
      } catch (e) {
        results.push(`✗ 无法移除 ${action.file}: ${e}`);
      }
    }
  }

  return results;
}
