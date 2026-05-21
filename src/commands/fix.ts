import { resolve } from "node:path";
import { existsSync } from "node:fs";
import ora from "ora";
import { getAllRules } from "../rules/index.js";
import { scanFiles, scanGitignore } from "../scanners/index.js";
import { printFixResults } from "../output/index.js";
import {
  generateGitignoreFixes,
  applyGitignoreFixes,
  generateHistoryFixes,
} from "../fixers/index.js";
import type { SecretMatch, GitignoreIssue } from "../types.js";

interface FixOptions {
  repo?: string;
  auto?: boolean;
  only?: "gitignore" | "history";
  dryRun?: boolean;
  rules?: string;
}

export async function fixCommand(options: FixOptions): Promise<void> {
  const spinner = ora();

  try {
    const repoDir = process.cwd();

    if (!existsSync(`${repoDir}/.git`)) {
      throw new Error("当前目录不是 git 仓库");
    }

    const rules = getAllRules(options.rules);
    const dryRun = options.dryRun || false;

    if (dryRun) {
      console.log("\n🔍 干跑模式 — 不会实际修改任何文件\n");
    }

    // Scan for issues
    spinner.start("扫描问题...");
    const fileResult = await scanFiles(repoDir, rules);
    const gitignoreResult = scanGitignore(repoDir);
    spinner.succeed("扫描完成");

    const allMatches = fileResult.matches;
    const gitignoreIssues = gitignoreResult.issues;

    if (allMatches.length === 0 && gitignoreIssues.length === 0) {
      console.log("\n✅ 未发现问题，无需修复\n");
      return;
    }

    console.log(`\n发现 ${allMatches.length} 个密钥泄露，${gitignoreIssues.length} 个 .gitignore 问题\n`);

    // Fix .gitignore
    if (!options.only || options.only === "gitignore") {
      if (gitignoreIssues.length > 0) {
        console.log("📁 修复 .gitignore...");
        const gitignoreActions = generateGitignoreFixes(repoDir, gitignoreIssues);
        const results = applyGitignoreFixes(repoDir, gitignoreActions, dryRun);
        printFixResults(results);
        console.log();
      }
    }

    // Provide history fix suggestions
    if (!options.only || options.only === "history") {
      const historyMatches = allMatches.filter((m) => m.commit);
      if (historyMatches.length > 0) {
        console.log("📜 Git 历史中的泄露需要手动清理：\n");
        const historyActions = generateHistoryFixes(historyMatches);
        for (const action of historyActions) {
          console.log(`  • ${action.description}`);
          if (action.command) {
            console.log(`    ${action.command}`);
          }
        }
        console.log();
      }
    }

    // Print warnings for code secrets
    const codeMatches = allMatches.filter((m) => !m.commit);
    if (codeMatches.length > 0) {
      console.log("⚠️  当前代码中的密钥需要手动处理：\n");
      for (const match of codeMatches) {
        console.log(`  • ${match.file}:${match.line} - ${match.rule.name}`);
        console.log(`    建议: 使用环境变量或配置文件替代硬编码的密钥`);
      }
      console.log();
    }

    // Summary
    if (dryRun) {
      console.log("💡 以上为预览，移除 --dry-run 参数执行实际修复\n");
    } else {
      console.log("✅ 修复完成！请检查更改并提交。\n");
      console.log("⚠️  重要: 如果密钥已泄露，请立即轮换密钥！\n");
    }
  } catch (error) {
    spinner.fail(`错误: ${error}`);
    process.exit(1);
  }
}
