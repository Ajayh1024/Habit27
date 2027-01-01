/**
 * Optional Netlify Serverless Web Push Dispatcher (Closed-tab delivery)
 *
 * Security notes:
 * - Store VAPID_PRIVATE_KEY and SUPABASE_SERVICE_ROLE_KEY strictly as server
 *   environment variables in Netlify (NEVER prefix with VITE_).
 * - Install `web-push` in your serverless build environment if enabling
 *   scheduled background dispatch.
 *
 * Expected env vars:
 *   VAPID_PUBLIC_KEY
 *   VAPID_PRIVATE_KEY
 *   VAPID_SUBJECT (e.g. mailto:you@example.com)
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */
export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }
  const hasKeys = Boolean(
    process.env.VAPID_PUBLIC_KEY
      && process.env.VAPID_PRIVATE_KEY
      && process.env.SUPABASE_URL
      && process.env.SUPABASE_SERVICE_ROLE_KEY,
  )
  if (!hasKeys) {
    return {
      statusCode: 503,
      body: JSON.stringify({
        error: 'Web Push server keys are not configured. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY in Netlify environment variables.',
      }),
    }
  }
  // Verify bearer secret before dispatching scheduled notifications
  const authHeader = event.headers?.authorization || ''
  if (!process.env.PUSH_CRON_SECRET || authHeader !== `Bearer ${process.env.PUSH_CRON_SECRET}`) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) }
  }
  return {
    statusCode: 200,
    body: JSON.stringify({ ok: true, message: 'Serverless Web Push endpoint ready. Attach web-push package and Netlify cron schedule to deliver payloads.' }),
  }
}
