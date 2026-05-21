import * as core from "@actions/core";
import * as github from "@actions/github";
import { resolve } from "node:path";
import { getAllRules } from "./rules/index.js";
import { scanFiles, scanGitHistory, scanGitignore } from "./scanners/index.js";
import { generateJsonReport } from "./output/json-report.js";
import { generateGitignoreFixes, applyGitignoreFixes } from "./fixers/index.js";
import type { SecretMatch } from "./types.js";

async function run(): Promise<void> {
  try {
    const mode = core.getInput("mode") || "full";
    const rulesPath = core.getInput("rules") || undefined;
    const failOnFound = core.getInput("fail-on-found") !== "false";
    const autoFix = core.getInput("auto-fix") === "true";
    const createIssue = core.getInput("create-issue") !== "false";

    const repoDir = process.env.GITHUB_WORKSPACE || process.cwd();
    const rules = getAllRules(rulesPath);

    let allMatches: SecretMatch[] = [];
    let filesScanned = 0;
    let commitsScanned = 0;

    // Scan current files
    if (mode === "full" || mode === "current") {
      const result = await scanFiles(repoDir, rules);
      filesScanned = result.filesScanned;
      allMatches.push(...result.matches);
      core.info(`Scanned ${filesScanned} files, found ${result.matches.length} issues`);
    }

    // Scan git history
    if (mode === "full" || mode === "history") {
      const result = scanGitHistory(repoDir, rules);
      commitsScanned = result.commitsScanned;
      allMatches.push(...result.matches);
      core.info(`Scanned ${commitsScanned} commits, found ${result.matches.length} issues`);
    }

    // Check .gitignore
    const gitignoreResult = scanGitignore(repoDir);

    // Auto-fix if enabled
    if (autoFix && gitignoreResult.issues.length > 0) {
      const actions = generateGitignoreFixes(repoDir, gitignoreResult.issues);
      applyGitignoreFixes(repoDir, actions);
      core.info("Auto-fixed .gitignore issues");
    }

    // Generate report
    const repo = github.context.repo;
    const repoName = `${repo.owner}/${repo.repo}`;

    generateJsonReport(
      repoName,
      mode,
      filesScanned,
      commitsScanned,
      allMatches,
      gitignoreResult.issues,
      [],
      resolve(repoDir, "secret-scan-report.json")
    );

    // Create issue if enabled and issues found
    if (createIssue && allMatches.length > 0) {
      const token = core.getInput("github-token") || process.env.GITHUB_TOKEN;
      if (token) {
        const octokit = github.getOctokit(token);

        const critical = allMatches.filter(
          (m) => m.rule.severity === "critical"
        ).length;
        const high = allMatches.filter(
          (m) => m.rule.severity === "high"
        ).length;

        const issueBody = createIssueBody(
          repoName,
          mode,
          filesScanned,
          commitsScanned,
          allMatches,
          gitignoreResult.issues
        );

        await octokit.rest.issues.create({
          owner: repo.owner,
          repo: repo.repo,
          title: `🔐 Secret Scanner: 发现 ${allMatches.length} 个密钥泄露`,
          body: issueBody,
          labels: ["security", "secret-scanner"],
        });

        core.info("Created GitHub issue for secret leaks");
      }
    }

    // Set outputs
    const criticalCount = allMatches.filter((m) => m.rule.severity === "critical").length;
    core.setOutput("issues-found", allMatches.length.toString());
    core.setOutput("critical", criticalCount.toString());
    core.setOutput("report-path", resolve(repoDir, "secret-scan-report.json"));

    // Fail if issues found
    if (failOnFound && allMatches.length > 0) {
      core.setFailed(`发现 ${allMatches.length} 个密钥泄露`);
    }
  } catch (error) {
    core.setFailed(`Action failed: ${error}`);
  }
}

function createIssueBody(
  repo: string,
  mode: string,
  filesScanned: number,
  commitsScanned: number,
  matches: SecretMatch[],
  gitignoreIssues: Array<{ type: string; file?: string; rule?: string; suggestion: string }>
): string {
  const critical = matches.filter((m) => m.rule.severity === "critical").length;
  const high = matches.filter((m) => m.rule.severity === "high").length;

  let body = `## 🔐 API Key 泄露检测报告

**扫描时间**: ${new Date().toISOString()}
**仓库**: ${repo}
**扫描模式**: ${mode}

### 概览

| 指标 | 数值 |
|------|------|
| 扫描文件 | ${filesScanned} |
| 扫描提交 | ${commitsScanned} |
| Critical | ${critical} |
| High | ${high} |

### 发现的问题

| 文件 | 行号 | 类型 | 严重程度 | 提交 |
|------|------|------|----------|------|
`;

  for (const match of matches.slice(0, 50)) {
    body += `| ${match.file} | ${match.line} | ${match.rule.name} | ${match.rule.severity} | ${match.commit || "-"} |\n`;
  }

  if (matches.length > 50) {
    body += `\n> 显示前 50 条，共 ${matches.length} 条\n`;
  }

  if (gitignoreIssues.length > 0) {
    body += `\n### .gitignore 问题\n\n`;
    for (const issue of gitignoreIssues) {
      body += `- ${issue.suggestion}\n`;
    }
  }

  body += `\n### 建议操作

1. 立即轮换已泄露的密钥
2. 运行 \`npx github-secret-scanner fix\` 自动修复
3. 检查 git 历史中是否有其他泄露

---
*由 [github-secret-scanner](https://github.com/Han-cy830/github-secret-scanner) 自动生成*`;

  return body;
}

run();
