const WELSH_PREFIX = 'cy_';
const LEGACY_WELSH_SUFFIX = '_cy';
const WELSH_LABEL_SUFFIX = ' - Welsh version';

export function isWelshEnforcementParameter(name: string): boolean {
  return name.startsWith(WELSH_PREFIX);
}

export function getWelshResponseBaseName(name: string): string | undefined {
  if (isWelshEnforcementParameter(name)) {
    return name.slice(WELSH_PREFIX.length);
  }
  return name.endsWith(LEGACY_WELSH_SUFFIX) ? name.slice(0, -LEGACY_WELSH_SUFFIX.length) : undefined;
}

export function labelWelshEnforcementParameter(prompt: string): string {
  const label = prompt.trim();
  return label.toLowerCase().endsWith(WELSH_LABEL_SUFFIX.toLowerCase()) ? label : `${label}${WELSH_LABEL_SUFFIX}`;
}
