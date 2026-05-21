import { execSync } from "node:child_process";
import { Octokit } from "@octokit/rest";

export interface AuthResult {
  octokit: Octokit;
  method: "token" | "gh-cli" | "env";
  username: string;
}

function getGhCliToken(): string | null {
  try {
    const result = execSync("gh auth token", {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
    return result || null;
  } catch {
    return null;
  }
}

function getGhCliUsername(): string | null {
  try {
    const result = execSync("gh api user --jq .login", {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
    return result || null;
  } catch {
    return null;
  }
}

export async function authenticate(
  tokenArg?: string
): Promise<AuthResult> {
  // Priority 1: --token argument
  if (tokenArg) {
    const octokit = new Octokit({ auth: tokenArg });
    const { data } = await octokit.users.getAuthenticated();
    return { octokit, method: "token", username: data.login };
  }

  // Priority 2: GITHUB_TOKEN env var
  const envToken = process.env.GITHUB_TOKEN;
  if (envToken) {
    const octokit = new Octokit({ auth: envToken });
    const { data } = await octokit.users.getAuthenticated();
    return { octokit, method: "env", username: data.login };
  }

  // Priority 3: gh CLI
  const ghToken = getGhCliToken();
  if (ghToken) {
    const octokit = new Octokit({ auth: ghToken });
    const username = getGhCliUsername() || "unknown";
    return { octokit, method: "gh-cli", username };
  }

  throw new Error(
    "未找到 GitHub 认证。请使用以下方式之一:\n" +
      "  1. --token <your-token>\n" +
      "  2. 设置 GITHUB_TOKEN 环境变量\n" +
      "  3. 运行 gh auth login"
  );
}
