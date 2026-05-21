import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";
import ora from "ora";
import { authenticate } from "../auth/github.js";
import { getAllRules } from "../rules/index.js";
import { scanFiles, scanGitHistory, scanGitignore } from "../scanners/index.js";
import {
  printHeader,
  printSection,
  printMatches,
  printGitignoreIssues,
  printSummary,
  printFixActions,
  generateJsonReport,
  generateHtmlReport,
} from "../output/index.js";
import { generateHistoryFixes, generateGitignoreFixes } from "../fixers/index.js";
import type { ScanMode, OutputFormat, SecretMatch, GitignoreIssue } from "../types.js";

interface ScanOptions {
  repo?: string;
  allPublic?: boolean;
  mode?: ScanMode;
  rules?: string;
  output?: OutputFormat;
  file?: string;
  token?: string;
}

function isGitRepo(dir: string): boolean {
  return existsSync(`${dir}/.git`);
}

function getRepoName(dir: string): string {
  try {
    const url = execSync("git remote get-url origin", {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
    const match = url.match(/github\.com[:/]([^/]+\/[^/.]+)/);
    return match ? match[1] : "local";
  } catch {
    return "local";
  }
}

export async function scanCommand(options: ScanOptions): Promise<void> {
  const spinner = ora();

  try {
    // Determine repo directory
    let repoDir = process.cwd();
    let repoName = "local";

    if (options.repo) {
      // Clone remote repo to temp dir
      spinner.start(`克隆仓库 ${options.repo}...`);
      const tmpDir = `/tmp/secret-scan-${Date.now()}`;
      execSync(`gh repo clone ${options.repo} ${tmpDir} -- --quiet`, {
        stdio: "pipe",
      });
      repoDir = tmpDir;
      repoName = options.repo;
      spinner.succeed(`已克隆 ${options.repo}`);
    } else if (isGitRepo(repoDir)) {
      repoName = getRepoName(repoDir);
    }

    // Authenticate
    spinner.start("认证 GitHub...");
    const auth = await authenticate(options.token);
    spinner.succeed(`已认证: ${auth.username} (${auth.method})`);

    // Load rules
    const rules = getAllRules(options.rules);

    const mode = options.mode || "full";
    let allMatches: SecretMatch[] = [];
    let gitignoreIssues: GitignoreIssue[] = [];
    let filesScanned = 0;
    let commitsScanned = 0;

    printHeader(auth.method, auth.username, repoName, mode);

    // Scan current files
    if (mode === "full" || mode === "current") {
      spinner.start("扫描当前代码...");
      const fileResult = await scanFiles(repoDir, rules);
      filesScanned = fileResult.filesScanned;
      allMatches.push(...fileResult.matches);
      spinner.succeed(`已扫描 ${filesScanned} 个文件`);

      printSection("当前代码扫描");
      printMatches(fileResult.matches);
    }

    // Scan git history
    if (mode === "full" || mode === "history") {
      spinner.start("扫描 Git 历史...");
      const historyResult = scanGitHistory(repoDir, rules);
      commitsScanned = historyResult.commitsScanned;
      allMatches.push(...historyResult.matches);
      spinner.succeed(`已扫描 ${commitsScanned} 个提交`);

      printSection("Git 历史扫描");
      printMatches(historyResult.matches);
    }

    // Check .gitignore
    if (mode === "full" || mode === "gitignore") {
      spinner.start("检查 .gitignore...");
      const gitignoreResult = scanGitignore(repoDir);
      gitignoreIssues = gitignoreResult.issues;
      spinner.succeed(".gitignore 检查完成");

      printSection(".gitignore 检查");
      printGitignoreIssues(gitignoreIssues);
    }

    // Generate fix actions
    const fixActions = [
      ...generateGitignoreFixes(repoDir, gitignoreIssues),
      ...generateHistoryFixes(allMatches),
    ];

    // Print summary
    printSummary(filesScanned, commitsScanned, allMatches, gitignoreIssues);
    printFixActions(fixActions);

    // Generate report files
    if (options.output && options.file) {
      spinner.start(`生成 ${options.output} 报告...`);

      if (options.output === "json") {
        generateJsonReport(
          repoName,
          mode,
          filesScanned,
          commitsScanned,
          allMatches,
          gitignoreIssues,
          fixActions,
          resolve(options.file)
        );
      } else if (options.output === "html") {
        generateHtmlReport(
          repoName,
          mode,
          filesScanned,
          commitsScanned,
          allMatches,
          gitignoreIssues,
          fixActions,
          resolve(options.file)
        );
      }

      spinner.succeed(`报告已保存到 ${options.file}`);
    }

    // Exit with code if issues found
    if (allMatches.length > 0) {
      process.exit(1);
    }
  } catch (error) {
    spinner.fail(`错误: ${error}`);
    process.exit(1);
  }
}
