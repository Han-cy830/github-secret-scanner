#!/usr/bin/env node

import { Command } from "commander";
import { scanCommand } from "./commands/scan.js";
import { fixCommand } from "./commands/fix.js";

const program = new Command();

program
  .name("github-secret-scanner")
  .description("检测和修复 GitHub 仓库中的 API key 泄露")
  .version("1.0.0");

program
  .command("scan")
  .description("扫描仓库中的密钥泄露")
  .option("-r, --repo <repo>", "GitHub 仓库 (owner/repo)")
  .option("--all-public", "扫描所有公开仓库")
  .option(
    "-m, --mode <mode>",
    "扫描模式: full, current, history, gitignore",
    "full"
  )
  .option("--rules <file>", "自定义规则文件路径")
  .option("-o, --output <format>", "输出格式: json, html")
  .option("-f, --file <file>", "报告输出文件路径")
  .option("-t, --token <token>", "GitHub token")
  .action(scanCommand);

program
  .command("fix")
  .description("修复发现的问题")
  .option("-r, --repo <repo>", "GitHub 仓库 (owner/repo)")
  .option("--auto", "自动修复（只修复安全部分）")
  .option(
    "--only <type>",
    "只修复指定类型: gitignore, history"
  )
  .option("--dry-run", "干跑模式，不实际修改")
  .option("--rules <file>", "自定义规则文件路径")
  .action(fixCommand);

program.parse();
