const FALSE_POSITIVES = [
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, // UUID
  /^[0-9a-f]{32,}$/i, // hex hash
  /^[A-Za-z0-9+/]{100,}={0,2}$/, // base64 image/data
  /^\/[a-zA-Z0-9/_.-]+$/, // file path
  /^https?:\/\//, // URL
  /^\d{10,}$/, // timestamp
  /^[a-f0-9]{40}$/i, // SHA1
  /^[a-f0-9]{64}$/i, // SHA256
];

export function calculateEntropy(str: string): number {
  const freq: Record<string, number> = {};
  for (const char of str) {
    freq[char] = (freq[char] || 0) + 1;
  }

  let entropy = 0;
  const len = str.length;
  for (const count of Object.values(freq)) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

export function isSuspicious(str: string): boolean {
  if (str.length < 20) return false;

  for (const pattern of FALSE_POSITIVES) {
    if (pattern.test(str)) return false;
  }

  const entropy = calculateEntropy(str);

  if (entropy >= 4.5 && str.length >= 32) return true;
  if (entropy >= 5.0 && str.length >= 20) return true;

  return false;
}

export function findHighEntropyStrings(
  content: string,
  minLength = 20
): Array<{ value: string; index: number; entropy: number }> {
  const results: Array<{ value: string; index: number; entropy: number }> = [];
  const regex = new RegExp(`[A-Za-z0-9_\\-./+={}]${minLength},`, "g");
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    const value = match[0];
    if (isSuspicious(value)) {
      results.push({
        value,
        index: match.index,
        entropy: calculateEntropy(value),
      });
    }
  }

  return results;
}
