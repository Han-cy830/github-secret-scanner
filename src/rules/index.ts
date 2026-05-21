import { builtInRules } from "./built-in.js";
import { loadCustomRules } from "./custom.js";
import { isSuspicious, calculateEntropy } from "./entropy.js";
import type { SecretRule } from "../types.js";

export { builtInRules } from "./built-in.js";
export { loadCustomRules } from "./custom.js";
export { isSuspicious, calculateEntropy } from "./entropy.js";

export function getAllRules(customRulesPath?: string): SecretRule[] {
  const rules = [...builtInRules];
  if (customRulesPath) {
    rules.push(...loadCustomRules(customRulesPath));
  }
  return rules;
}
