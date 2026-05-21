import { writeFileSync } from "node:fs";
import type { SecretMatch, GitignoreIssue, FixAction } from "../types.js";

const HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Secret Scanner Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; padding: 2rem; color: #333; }
    .container { max-width: 900px; margin: 0 auto; }
    h1 { margin-bottom: 0.5rem; }
    .meta { color: #666; margin-bottom: 2rem; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .summary-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); text-align: center; }
    .summary-card .number { font-size: 2rem; font-weight: bold; }
    .summary-card .label { color: #666; font-size: 0.9rem; }
    .critical .number { color: #dc2626; }
    .high .number { color: #ea580c; }
    .warning .number { color: #ca8a04; }
    .pass .number { color: #16a34a; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2rem; }
    th, td { padding: 0.75rem 1rem; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; font-weight: 600; }
    .severity-critical { color: #dc2626; font-weight: bold; }
    .severity-high { color: #ea580c; font-weight: bold; }
    .severity-medium { color: #ca8a04; }
    .severity-warning { color: #ca8a04; }
    .fix-list { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .fix-item { padding: 0.5rem 0; border-bottom: 1px solid #eee; }
    .fix-item:last-child { border-bottom: none; }
    .fix-command { font-family: monospace; background: #f1f5f9; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.9rem; }
    @media print { body { background: white; padding: 0; } }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔐 Secret Scanner Report</h1>
    <div class="meta">
      <p>仓库: {{repository}}</p>
      <p>扫描时间: {{scanTime}}</p>
      <p>扫描模式: {{mode}}</p>
    </div>

    <div class="summary">
      <div class="summary-card"><div class="number">{{filesScanned}}</div><div class="label">扫描文件</div></div>
      <div class="summary-card"><div class="number">{{commitsScanned}}</div><div class="label">扫描提交</div></div>
      <div class="summary-card critical"><div class="number">{{critical}}</div><div class="label">Critical</div></div>
      <div class="summary-card warning"><div class="number">{{warning}}</div><div class="label">Warning</div></div>
    </div>

    {{#if matches.length}}
    <h2>发现的问题</h2>
    <table>
      <thead>
        <tr><th>文件</th><th>行号</th><th>类型</th><th>严重程度</th><th>提交</th></tr>
      </thead>
      <tbody>
        {{#each matches}}
        <tr>
          <td>{{file}}</td>
          <td>{{line}}</td>
          <td>{{rule.name}}</td>
          <td class="severity-{{rule.severity}}">{{rule.severity}}</td>
          <td>{{commit}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
    {{/if}}

    {{#if gitignoreIssues.length}}
    <h2>.gitignore 问题</h2>
    <table>
      <thead>
        <tr><th>类型</th><th>详情</th><th>建议</th></tr>
      </thead>
      <tbody>
        {{#each gitignoreIssues}}
        <tr>
          <td>{{type}}</td>
          <td>{{file}}{{rule}}</td>
          <td>{{suggestion}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
    {{/if}}

    {{#if fixActions.length}}
    <h2>建议操作</h2>
    <div class="fix-list">
      {{#each fixActions}}
      <div class="fix-item">
        <p><strong>{{description}}</strong></p>
        {{#if command}}<p><code class="fix-command">{{command}}</code></p>{{/if}}
      </div>
      {{/each}}
    </div>
    {{/if}}
  </div>
</body>
</html>`;

export function generateHtmlReport(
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
  const warning = gitignoreIssues.length;

  let html = HTML_TEMPLATE;
  const replacements: Record<string, string> = {
    repository,
    scanTime: new Date().toISOString(),
    mode,
    filesScanned: filesScanned.toString(),
    commitsScanned: commitsScanned.toString(),
    critical: critical.toString(),
    warning: warning.toString(),
  };

  for (const [key, value] of Object.entries(replacements)) {
    html = html.replace(new RegExp(`{{${key}}}`, "g"), value);
  }

  // Simple Handlebars-like rendering for arrays
  // For matches
  if (matches.length > 0) {
    const matchRows = matches
      .map(
        (m) =>
          `<tr><td>${m.file}</td><td>${m.line}</td><td>${m.rule.name}</td><td class="severity-${m.rule.severity}">${m.rule.severity}</td><td>${m.commit || "-"}</td></tr>`
      )
      .join("\n");
    html = html.replace(
      /{{#each matches}}[\s\S]*?{{\/each}}/g,
      matchRows
    );
    html = html.replace(/{{#if matches\.length}}/g, "");
    html = html.replace(/{{\/if}}/g, "");
  } else {
    html = html.replace(/{{#if matches\.length}}[\s\S]*?{{\/if}}/g, "");
  }

  // For gitignore issues
  if (gitignoreIssues.length > 0) {
    const issueRows = gitignoreIssues
      .map(
        (i) =>
          `<tr><td>${i.type}</td><td>${i.file || i.rule || "-"}</td><td>${i.suggestion}</td></tr>`
      )
      .join("\n");
    html = html.replace(
      /{{#each gitignoreIssues}}[\s\S]*?{{\/each}}/g,
      issueRows
    );
    html = html.replace(/{{#if gitignoreIssues\.length}}/g, "");
  } else {
    html = html.replace(
      /{{#if gitignoreIssues\.length}}[\s\S]*?{{\/if}}/g,
      ""
    );
  }

  // For fix actions
  if (fixActions.length > 0) {
    const actionItems = fixActions
      .map(
        (a) =>
          `<div class="fix-item"><p><strong>${a.description}</strong></p>${a.command ? `<p><code class="fix-command">${a.command}</code></p>` : ""}</div>`
      )
      .join("\n");
    html = html.replace(
      /{{#each fixActions}}[\s\S]*?{{\/each}}/g,
      actionItems
    );
    html = html.replace(/{{#if fixActions\.length}}/g, "");
  } else {
    html = html.replace(
      /{{#if fixActions\.length}}[\s\S]*?{{\/if}}/g,
      ""
    );
  }

  writeFileSync(outputFile, html);
}
