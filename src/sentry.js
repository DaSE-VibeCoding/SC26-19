// Sentry 前端接入
// 空 DSN → 不初始化（本地开发默认）；生产通过 VITE_SENTRY_DSN 打开。

export async function initSentry(app, router) {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (!dsn) return

  const Sentry = await import(/* @vite-ignore */ '@sentry/vue')

  const env = import.meta.env.VITE_SENTRY_ENV || import.meta.env.MODE
  const sampleRate = Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE || (env === 'production' ? 0.1 : 1.0))

  Sentry.init({
    app,
    dsn,
    environment: env,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    integrations: [Sentry.browserTracingIntegration({ router })],
    tracesSampleRate: sampleRate,
  })
}
