export type Severity = "critical" | "high" | "medium" | "low" | "warning";

export interface SecretRule {
  id: string;
  name: string;
  pattern: RegExp;
  severity: Severity;
  description: string;
  category: string;
}

export interface CustomRule {
  name: string;
  pattern: string;
  severity: Severity;
  description: string;
}

export interface SecretMatch {
  rule: SecretRule;
  file: string;
  line: number;
  column: number;
  match: string;
  masked: string;
  commit?: string;
  commitDate?: string;
  commitAuthor?: string;
}

export interface ScanResult {
  matches: SecretMatch[];
  filesScanned: number;
  commitsScanned: number;
  scanTime: number;
}

export interface GitignoreIssue {
  type: "missing_rule" | "sensitive_file_tracked";
  rule?: string;
  file?: string;
  suggestion: string;
}

export interface GitignoreResult {
  issues: GitignoreIssue[];
  ignoredPatterns: string[];
}

export interface FixAction {
  type: "add_gitignore" | "git_rm_cached" | "manual_action";
  description: string;
  command?: string;
  file?: string;
}

export interface Report {
  version: string;
  scanTime: string;
  repository: string;
  mode: string;
  summary: {
    filesScanned: number;
    commitsScanned: number;
    issuesFound: number;
    critical: number;
    high: number;
    medium: number;
    warning: number;
  };
  matches: SecretMatch[];
  gitignoreIssues: GitignoreIssue[];
  fixActions: FixAction[];
}

export type ScanMode = "full" | "current" | "history" | "gitignore";
export type OutputFormat = "terminal" | "json" | "html";
