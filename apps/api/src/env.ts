export interface Env {
  DB: D1Database;
  RATE_LIMITER?: RateLimit;
  OFF_BASE_URL: string;
  OFF_USER_AGENT: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  /** Gizlilik/Impressum sayfaları için işletmeci bilgisi; üçü de doluysa sayfalar yayında. */
  OPERATOR_NAME?: string;
  OPERATOR_ADDRESS?: string;
  OPERATOR_EMAIL?: string;
}

export interface Variables {
  deviceId: string;
  adminEmail: string;
}
