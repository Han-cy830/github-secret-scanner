import type { SecretMatch, FixAction } from "../types.js";

const ROTATION_URLS: Record<string, string> = {
  cloud: "https://console.aws.amazon.com/iam/home#/security_credentials",
  platform: "https://github.com/settings/tokens",
  ai: "https://platform.openai.com/api-keys",
  payment: "https://dashboard.stripe.com/apikeys",
  communication: "https://api.slack.com/apps",
  database: "请检查您的数据库提供商控制台",
  custom: "请检查对应服务的控制台",
  generic: "请检查对应服务的控制台",
};

export function generateHistoryFixes(
  matches: SecretMatch[]
): FixAction[] {
  const actions: FixAction[] = [];
  const categories = new Set(matches.map((m) => m.rule.category));

  // Group by file for filter-repo commands
  const files = new Set(matches.filter((m) => m.commit).map((m) => m.file));

  if (files.size > 0) {
    const fileList = Array.from(files).join(" ");
    actions.push({
      type: "manual_action",
      description: "清理 git 历史中的敏感文件（需要手动执行）",
      command: `git filter-repo --path ${Array.from(files).join(" --path ")} --invert-paths`,
    });
  }

  // Add rotation reminders for each category
  for (const category of categories) {
    const url = ROTATION_URLS[category] || ROTATION_URLS.generic;
    actions.push({
      type: "manual_action",
      description: `轮换 ${category} 类别的密钥`,
      command: `请访问: ${url}`,
    });
  }

  return actions;
}
