import { handleTelegramUpdate, type TelegramUpdate } from './telegramBot.ts';

async function timingSafeSecretCompare(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [providedDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedDigest, expectedDigest);
}

async function sendTelegramReply(botToken: string, payload: unknown): Promise<void> {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Telegram sendMessage failed (${response.status}): ${errText}`);
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return Response.json({
          ok: true,
          service: 'l2-atm-calc-bot',
          curriculum: {
            subjects: 10,
            coefficients: 17,
            credits: 30,
          },
        });
      }

      if (url.pathname === '/api/telegram/webhook' && request.method === 'POST') {
        const providedSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
        const isValidSecret =
          providedSecret.length > 0 &&
          (await timingSafeSecretCompare(providedSecret, env.TELEGRAM_WEBHOOK_SECRET));

        if (!isValidSecret) {
          console.error(
            JSON.stringify({
              message: 'telegram webhook unauthorized',
              path: url.pathname,
            })
          );
          return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
        }

        const update = (await request.json()) as TelegramUpdate;
        const reply = handleTelegramUpdate(
          update,
          env.WEB_APP_URL,
          env.BOT_USERNAME
        );

        if (reply) {
          await sendTelegramReply(env.TELEGRAM_BOT_TOKEN, reply);
          console.log(
            JSON.stringify({
              message: 'telegram reply sent',
              update_id: update.update_id,
              chat_id: reply.chat_id,
            })
          );
        }

        return Response.json({ ok: true });
      }

      if (url.pathname.startsWith('/api/')) {
        return Response.json({ ok: false, error: 'Not found' }, { status: 404 });
      }

      return env.ASSETS.fetch(request);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        JSON.stringify({
          message: 'worker request error',
          path: url.pathname,
          error: message,
        })
      );
      return Response.json({ ok: false, error: 'Internal server error' }, { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
