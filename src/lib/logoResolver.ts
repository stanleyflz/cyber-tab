export type LogoIconMode = 'auto' | 'custom-url' | 'monogram';

/**
 * Normalizes a user-entered URL, auto-prepending https:// when omitted.
 * Rejects dangerous protocols such as javascript: or data:.
 */
export function normalizeTargetUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractHostname(raw: string): string {
  const normalized = normalizeTargetUrl(raw);
  if (!normalized) return '';
  try {
    return new URL(normalized).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

/**
 * Returns the first Unicode character (safe for CJK, Latin, and Emoji) of `name`,
 * uppercasing ASCII letters. Falls back to the first letter of the hostname, then '#'.
 */
export function extractInitialChar(name: string, rawUrl: string): string {
  const trimmedName = name.trim();
  const firstFromName = trimmedName ? Array.from(trimmedName)[0] : '';
  if (firstFromName) {
    return /[a-z]/.test(firstFromName) ? firstFromName.toUpperCase() : firstFromName;
  }

  const host = extractHostname(rawUrl);
  const firstFromHost = host ? Array.from(host)[0] : '';
  if (firstFromHost) {
    return /[a-z]/.test(firstFromHost) ? firstFromHost.toUpperCase() : firstFromHost;
  }

  return '#';
}

export function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('[::1]') ||
    host.endsWith('.local') ||
    host.endsWith('.lan') ||
    host.endsWith('.internal') ||
    host.endsWith('.test')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  return false;
}

/**
 * Builds an ordered list of candidate logo URLs for a website shortcut.
 * Private/local hosts never leak hostnames to external favicon services.
 */
export function buildLogoCandidates(
  rawUrl: string,
  iconMode: LogoIconMode,
  customIconUrl: string,
): string[] {
  if (iconMode === 'monogram') {
    return [];
  }

  if (iconMode === 'custom-url') {
    const normalizedCustom = normalizeTargetUrl(customIconUrl);
    return normalizedCustom ? [normalizedCustom] : [];
  }

  const normalized = normalizeTargetUrl(rawUrl);
  if (!normalized) {
    return [];
  }

  try {
    const parsed = new URL(normalized);
    const candidates = [
      `${parsed.origin}/favicon.ico`,
      `${parsed.origin}/apple-touch-icon.png`,
    ];
    if (!isPrivateOrLocalHost(parsed.hostname)) {
      candidates.push(`https://icons.duckduckgo.com/ip3/${parsed.hostname}.ico`);
    }
    return candidates;
  } catch {
    return [];
  }
}
