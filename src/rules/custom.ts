import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import yaml from "js-yaml";
import type { CustomRule, SecretRule } from "../types.js";

interface CustomRulesFile {
  rules: CustomRule[];
}

export function loadCustomRules(filePath: string): SecretRule[] {
  const fullPath = resolve(filePath);
  const content = readFileSync(fullPath, "utf-8");
  const parsed = yaml.load(content) as CustomRulesFile;

  if (!parsed?.rules || !Array.isArray(parsed.rules)) {
    throw new Error(`无效的自定义规则文件: ${filePath}`);
  }

  return parsed.rules.map((rule, index) => ({
    id: `custom-${index}`,
    name: rule.name,
    pattern: new RegExp(rule.pattern, "g"),
    severity: rule.severity,
    description: rule.description,
    category: "custom",
  }));
}
