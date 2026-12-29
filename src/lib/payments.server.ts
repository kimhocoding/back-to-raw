// Server-only Toss Payments credentials helper. Never import from client components.
export const TOSS_TEST_SECRET_KEY = "test_sk_zXLkKEypNArWmo50nX3lmeaxYG5R";

export function getTossSecretKey(): string {
  const configured = process.env.TOSS_SECRET_KEY?.trim();
  return configured || TOSS_TEST_SECRET_KEY;
}

export function buildTossAuthHeader(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}
