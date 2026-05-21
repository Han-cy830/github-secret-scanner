import chalk from "chalk";
import type { SecretMatch, GitignoreIssue, FixAction, Severity } from "../types.js";

const SEVERITY_COLORS: Record<Severity, typeof chalk.Color> = {
  critical: "red",
  high: "red",
  medium: "yellow",
  low: "blue",
  warning: "yellow",
};

const SEVERITY_ICONS: Record<Severity, string> = {
  critical: "🔴",
  high: "🔴",
  medium: "🟡",
  low: "🔵",
  warning: "🟡",
};

export function printHeader(
  authMethod: string,
  username: string,
  repo: string,
  mode: string
): void {
  console.log(chalk.bold("\n🔐 GitHub Secret Scanner v1.0.0\n"));
  console.log(`认证方式: ${authMethod} (${username})`);
  console.log(`扫描仓库: ${repo}`);
  console.log(`扫描模式: ${mode}`);
  console.log(chalk.gray("\n" + "━".repeat(50) + "\n"));
}

export function printSection(title: string): void {
  console.log(chalk.bold(`📋 ${title}`));
}

export function printMatches(matches: SecretMatch[]): void {
  if (matches.length === 0) {
    console.log(chalk.green("  ✅ 未发现泄露\n"));
    return;
  }

  for (const match of matches) {
    const icon = SEVERITY_ICONS[match.rule.severity];
    const color = SEVERITY_COLORS[match.rule.severity];
    const commitInfo = match.commit
      ? chalk.gray(` (commit: ${match.commit}, ${match.commitDate})`)
      : "";

    console.log(
      `  ${icon} ${chalk[color](match.file)}:${match.line} - ${match.rule.name} ${chalk.gray(`(${match.masked})`)}${commitInfo}`
    );
  }
  console.log();
}

export function printGitignoreIssues(issues: GitignoreIssue[]): void {
  if (issues.length === 0) {
    console.log(chalk.green("  ✅ .gitignore 配置正确\n"));
    return;
  }

  for (const issue of issues) {
    if (issue.type === "missing_rule") {
      console.log(chalk.yellow(`  🟡 ${issue.suggestion}`));
    } else if (issue.type === "sensitive_file_tracked") {
      console.log(chalk.red(`  🔴 敏感文件已提交: ${issue.file}`));
    }
  }
  console.log();
}

export function printSummary(
  filesScanned: number,
  commitsScanned: number,
  matches: SecretMatch[],
  gitignoreIssues: GitignoreIssue[]
): void {
  const total = matches.length + gitignoreIssues.length;
  const critical = matches.filter(
    (m) => m.rule.severity === "critical"
  ).length;
  const high = matches.filter((m) => m.rule.severity === "high").length;
  const medium = matches.filter(
    (m) => m.rule.severity === "medium"
  ).length;
  const warning = gitignoreIssues.length;

  console.log(chalk.gray("━".repeat(50)));
  console.log(chalk.bold("\n📊 扫描结果汇总\n"));
  console.log(`  扫描文件: ${filesScanned}`);
  if (commitsScanned > 0) {
    console.log(`  扫描提交: ${commitsScanned}`);
  }
  console.log(`  发现问题: ${chalk.bold(total.toString())}`);
  console.log();
  if (critical > 0) console.log(chalk.red(`  🔴 Critical: ${critical}`));
  if (high > 0) console.log(chalk.red(`  🔴 High: ${high}`));
  if (medium > 0) console.log(chalk.yellow(`  🟡 Medium: ${medium}`));
  if (warning > 0) console.log(chalk.yellow(`  🟡 Warning: ${warning}`));
  console.log();
}

export function printFixActions(actions: FixAction[]): void {
  if (actions.length === 0) return;

  console.log(chalk.gray("━".repeat(50)));
  console.log(chalk.bold("\n💡 建议操作\n"));

  actions.forEach((action, i) => {
    console.log(chalk.bold(`  ${i + 1}. ${action.description}`));
    if (action.command) {
      console.log(chalk.cyan(`     → ${action.command}`));
    }
    console.log();
  });
}

export function printFixResults(results: string[]): void {
  for (const result of results) {
    if (result.startsWith("✓")) {
      console.log(chalk.green(`  ${result}`));
    } else if (result.startsWith("✗")) {
      console.log(chalk.red(`  ${result}`));
    } else if (result.startsWith("[DRY RUN]")) {
      console.log(chalk.yellow(`  ${result}`));
    } else {
      console.log(`  ${result}`);
    }
  }
}
