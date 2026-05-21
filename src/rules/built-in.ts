import type { SecretRule } from "../types.js";

export const builtInRules: SecretRule[] = [
  // Cloud Services - AWS
  {
    id: "aws-access-key",
    name: "AWS Access Key",
    pattern: /AKIA[0-9A-Z]{16}/g,
    severity: "critical",
    description: "AWS 访问密钥",
    category: "cloud",
  },
  {
    id: "aws-secret-key",
    name: "AWS Secret Key",
    pattern: /(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/g,
    severity: "critical",
    description: "AWS 秘密密钥",
    category: "cloud",
  },

  // Code Platforms
  {
    id: "github-token",
    name: "GitHub Token",
    pattern: /gh[pousr]_[A-Za-z0-9]{36,}/g,
    severity: "critical",
    description: "GitHub 个人访问令牌",
    category: "platform",
  },
  {
    id: "gitlab-token",
    name: "GitLab Token",
    pattern: /glpat-[A-Za-z0-9\-]{20,}/g,
    severity: "critical",
    description: "GitLab 个人访问令牌",
    category: "platform",
  },

  // AI Services
  {
    id: "openai-key",
    name: "OpenAI API Key",
    pattern: /sk-[A-Za-z0-9]{20,}/g,
    severity: "critical",
    description: "OpenAI API 密钥",
    category: "ai",
  },
  {
    id: "anthropic-key",
    name: "Anthropic API Key",
    pattern: /sk-ant-[A-Za-z0-9\-]{20,}/g,
    severity: "critical",
    description: "Anthropic API 密钥",
    category: "ai",
  },

  // Payment
  {
    id: "stripe-secret-key",
    name: "Stripe Secret Key",
    pattern: /sk_live_[A-Za-z0-9]{24,}/g,
    severity: "critical",
    description: "Stripe 生产环境密钥",
    category: "payment",
  },
  {
    id: "stripe-restricted-key",
    name: "Stripe Restricted Key",
    pattern: /rk_live_[A-Za-z0-9]{24,}/g,
    severity: "high",
    description: "Stripe 受限密钥",
    category: "payment",
  },

  // Communication
  {
    id: "slack-token",
    name: "Slack Token",
    pattern: /xox[bporas]-[A-Za-z0-9\-]+/g,
    severity: "high",
    description: "Slack 令牌",
    category: "communication",
  },
  {
    id: "slack-webhook",
    name: "Slack Webhook",
    pattern:
      /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/g,
    severity: "high",
    description: "Slack Webhook URL",
    category: "communication",
  },
  {
    id: "discord-token",
    name: "Discord Token",
    pattern: /[MN][A-Za-z\d]{23,}\.[\w-]{6}\.[\w-]{27,}/g,
    severity: "high",
    description: "Discord 令牌",
    category: "communication",
  },

  // Database
  {
    id: "mongodb-uri",
    name: "MongoDB Connection URI",
    pattern: /mongodb(\+srv)?:\/\/[^@\s]+@[^/\s]+/g,
    severity: "critical",
    description: "MongoDB 连接字符串（含凭证）",
    category: "database",
  },
  {
    id: "postgres-uri",
    name: "PostgreSQL Connection URI",
    pattern: /postgres(ql)?:\/\/[^@\s]+@[^/\s]+/g,
    severity: "critical",
    description: "PostgreSQL 连接字符串（含凭证）",
    category: "database",
  },
  {
    id: "mysql-uri",
    name: "MySQL Connection URI",
    pattern: /mysql:\/\/[^@\s]+@[^/\s]+/g,
    severity: "critical",
    description: "MySQL 连接字符串（含凭证）",
    category: "database",
  },
  {
    id: "redis-uri",
    name: "Redis Connection URI",
    pattern: /rediss?:\/\/[^@\s]+@[^/\s]+/g,
    severity: "high",
    description: "Redis 连接字符串（含凭证）",
    category: "database",
  },

  // Generic Secrets
  {
    id: "private-key",
    name: "Private Key",
    pattern: /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
    severity: "critical",
    description: "私钥文件",
    category: "generic",
  },
  {
    id: "jwt-token",
    name: "JWT Token",
    pattern: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    severity: "high",
    description: "JWT 令牌",
    category: "generic",
  },
  {
    id: "generic-api-key",
    name: "Generic API Key",
    pattern:
      /(?:api[_-]?key|apikey|api[_-]?secret)\s*[:=]\s*['"]([A-Za-z0-9_\-]{20,})['"]/gi,
    severity: "high",
    description: "通用 API 密钥赋值",
    category: "generic",
  },
  {
    id: "generic-secret-key",
    name: "Generic Secret Key",
    pattern:
      /(?:secret[_-]?key|SECRET[_-]?KEY)\s*[:=]\s*['"]([A-Za-z0-9_\-]{20,})['"]/gi,
    severity: "high",
    description: "通用 Secret Key 赋值",
    category: "generic",
  },
  {
    id: "generic-password",
    name: "Password Assignment",
    pattern:
      /(?:password|passwd|pwd)\s*[:=]\s*['"]([^\s'"]{8,})['"]/gi,
    severity: "high",
    description: "密码赋值",
    category: "generic",
  },
  {
    id: "bearer-token",
    name: "Bearer Token",
    pattern: /Bearer\s+[A-Za-z0-9_\-\.]{20,}/g,
    severity: "high",
    description: "Bearer 令牌",
    category: "generic",
  },
];
