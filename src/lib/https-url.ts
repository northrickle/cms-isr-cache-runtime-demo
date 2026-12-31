export function httpsUrl(value?: string): string | undefined {
  const url = value && URL.parse(value.trim());
  return url && url.protocol === "https:" ? url.href : undefined;
}
