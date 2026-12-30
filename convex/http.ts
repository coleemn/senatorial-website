import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';

const http = httpRouter();

http.route({
  path: '/health',
  method: 'GET',
  handler: httpAction(async () => {
    return new Response(JSON.stringify({ ok: true, backend: 'convex' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }),
});

http.route({
  path: '/mpesa/callback',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    const providedToken = url.searchParams.get('token') || '';
    const rawJson = await request.text();

    const outcome = await ctx.runAction(internal.mpesaActions.processCallback, {
      rawJson,
      providedToken,
    });

    if (!outcome.accepted) {
      console.warn('[M-Pesa callback rejected]', outcome.reason);
    }

    return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: 'Accepted' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }),
});

export default http;
