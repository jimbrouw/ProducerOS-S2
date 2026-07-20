/**
 * Provider responses can contain request metadata or account-specific detail.
 * Keep those payloads out of local receipts and producer-facing errors.
 */
export function safeYouTubeProviderFailure(provider: "YouTube Data API" | "YouTube Analytics API" | "YouTube Reporting API", operation: string, status: number) {
  if (status === 401 || status === 403) return `${provider} access is blocked or expired for the connected channel.`;
  return `${provider} ${operation} failed; retry the request from ProducerOS.`;
}
