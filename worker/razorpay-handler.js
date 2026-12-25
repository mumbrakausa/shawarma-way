/**
 * Shawarma Way — Razorpay Standard Checkout handlers for Cloudflare Workers + D1
 * Zero external dependencies (uses native Web Crypto API + fetch).
 *
 * Required Worker Secrets (NEVER commit these to GitHub):
 *   - RAZORPAY_KEY_ID          (e.g. rzp_test_xxxx or rzp_live_xxxx)
 *   - RAZORPAY_KEY_SECRET      (secret key from Razorpay Dashboard)
 *   - RAZORPAY_WEBHOOK_SECRET  (optional, for POST /payments/razorpay/webhook)
 *
 * Required D1 columns on `orders` table (run once):
 *   ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT;
 *   ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT;
 *   ALTER TABLE orders ADD COLUMN paid_at TEXT;
 */

const RAZORPAY_API = 'https://api.razorpay.com/v1';

function jsonResponse(body, status, corsHeaders) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json' }, corsHeaders || {})
  });
}

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function basicAuthHeader(keyId, keySecret) {
  return 'Basic ' + btoa(keyId + ':' + keySecret);
}

/**
 * POST /payments/razorpay/create-order
 * Body: { order_code, track_token }
 * Server fetches authoritative total from D1 — never trusts client amount.
 */
export async function handleRazorpayCreateOrder(request, env, corsHeaders) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return jsonResponse({ ok: false, error: 'Razorpay is not configured on the server.' }, 503, corsHeaders);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400, corsHeaders);
  }

  const orderCode = String(body.order_code || '').trim();
  const trackToken = String(body.track_token || '').trim();
  if (!orderCode || !trackToken) {
    return jsonResponse({ ok: false, error: 'order_code and track_token are required.' }, 400, corsHeaders);
  }

  const order = await env.DB.prepare(
    'SELECT id, order_code, track_token, total, status, payment_status, razorpay_order_id, razorpay_payment_id FROM orders WHERE order_code = ? AND track_token = ?'
  )
    .bind(orderCode, trackToken)
    .first();

  if (!order) {
    return jsonResponse({ ok: false, error: 'Order not found.' }, 404, corsHeaders);
  }

  if (order.status === 'cancelled') {
    return jsonResponse({ ok: false, error: 'Order is cancelled.' }, 409, corsHeaders);
  }

  if (order.payment_status === 'paid') {
    return jsonResponse({
      ok: false,
      already_paid: true,
      razorpay_payment_id: order.razorpay_payment_id || '',
      error: 'Order is already paid.'
    }, 409, corsHeaders);
  }

  const amountPaise = Math.round(Number(order.total) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    return jsonResponse({ ok: false, error: 'Invalid order total for online payment.' }, 400, corsHeaders);
  }

  // Reuse existing Razorpay order if already created for this unpaid order
  if (order.razorpay_order_id) {
    return jsonResponse({
      ok: true,
      key_id: env.RAZORPAY_KEY_ID,
      razorpay_order_id: order.razorpay_order_id,
      amount: amountPaise,
      currency: 'INR',
      order_code: order.order_code
    }, 200, corsHeaders);
  }

  const rzpResp = await fetch(RAZORPAY_API + '/orders', {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: String(order.order_code).slice(0, 40),
      notes: {
        order_code: order.order_code
      }
    })
  });

  const rzpData = await rzpResp.json().catch(() => null);
  if (!rzpResp.ok || !rzpData || !rzpData.id) {
    const msg = (rzpData && rzpData.error && rzpData.error.description) || 'Failed to create Razorpay order.';
    return jsonResponse({ ok: false, error: msg }, 502, corsHeaders);
  }

  await env.DB.prepare(
    'UPDATE orders SET razorpay_order_id = ? WHERE id = ?'
  )
    .bind(rzpData.id, order.id)
    .run();

  return jsonResponse({
    ok: true,
    key_id: env.RAZORPAY_KEY_ID,
    razorpay_order_id: rzpData.id,
    amount: rzpData.amount,
    currency: rzpData.currency || 'INR',
    order_code: order.order_code
  }, 200, corsHeaders);
}

/**
 * POST /payments/razorpay/verify
 * Body: { order_code, track_token, razorpay_order_id, razorpay_payment_id, razorpay_signature }
 */
export async function handleRazorpayVerify(request, env, corsHeaders) {
  if (!env.RAZORPAY_KEY_SECRET) {
    return jsonResponse({ ok: false, error: 'Razorpay is not configured on the server.' }, 503, corsHeaders);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400, corsHeaders);
  }

  const orderCode = String(body.order_code || '').trim();
  const trackToken = String(body.track_token || '').trim();
  const rzpOrderId = String(body.razorpay_order_id || '').trim();
  const rzpPaymentId = String(body.razorpay_payment_id || '').trim();
  const rzpSignature = String(body.razorpay_signature || '').trim();

  if (!orderCode || !trackToken || !rzpOrderId || !rzpPaymentId || !rzpSignature) {
    return jsonResponse({ ok: false, error: 'Missing required payment verification fields.' }, 400, corsHeaders);
  }

  const order = await env.DB.prepare(
    'SELECT id, order_code, payment_status, razorpay_order_id, razorpay_payment_id FROM orders WHERE order_code = ? AND track_token = ?'
  )
    .bind(orderCode, trackToken)
    .first();

  if (!order) {
    return jsonResponse({ ok: false, error: 'Order not found.' }, 404, corsHeaders);
  }

  // Idempotent return if webhook or earlier verify already marked order paid
  if (order.payment_status === 'paid' && order.razorpay_order_id === rzpOrderId) {
    return jsonResponse({
      ok: true,
      payment_status: 'paid',
      order_code: order.order_code,
      razorpay_payment_id: order.razorpay_payment_id || rzpPaymentId
    }, 200, corsHeaders);
  }

  // Prevent substituting a paid Razorpay order from a different Shawarma Way order
  if (!order.razorpay_order_id || order.razorpay_order_id !== rzpOrderId) {
    return jsonResponse({ ok: false, error: 'Razorpay order ID mismatch.' }, 400, corsHeaders);
  }

  const expectedSig = await hmacSha256Hex(env.RAZORPAY_KEY_SECRET, rzpOrderId + '|' + rzpPaymentId);
  if (!timingSafeEqualStr(expectedSig, rzpSignature)) {
    return jsonResponse({ ok: false, error: 'Payment signature verification failed.' }, 400, corsHeaders);
  }

  await env.DB.prepare(
    "UPDATE orders SET payment_status = 'paid', razorpay_payment_id = ?, paid_at = ? WHERE id = ?"
  )
    .bind(rzpPaymentId, new Date().toISOString(), order.id)
    .run();

  return jsonResponse({
    ok: true,
    payment_status: 'paid',
    order_code: order.order_code,
    razorpay_payment_id: rzpPaymentId
  }, 200, corsHeaders);
}

/**
 * POST /payments/razorpay/webhook (recommended)
 * Configure webhook URL in Razorpay Dashboard:
 *   https://shawarma-way-login.shawarmaway.workers.dev/payments/razorpay/webhook
 * Events: payment.captured, order.paid, payment.failed
 */
export async function handleRazorpayWebhook(request, env) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ ok: false, error: 'Webhook secret not configured.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') || '';
  const expected = await hmacSha256Hex(env.RAZORPAY_WEBHOOK_SECRET, rawBody);

  if (!timingSafeEqualStr(expected, signature)) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid webhook signature.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const payment = event?.payload?.payment?.entity;
  const rzpOrderId = payment?.order_id || event?.payload?.order?.entity?.id || '';
  const rzpPaymentId = payment?.id || '';

  if (rzpOrderId) {
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      await env.DB.prepare(
        "UPDATE orders SET payment_status = 'paid', razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), paid_at = COALESCE(paid_at, ?) WHERE razorpay_order_id = ?"
      )
        .bind(rzpPaymentId, new Date().toISOString(), rzpOrderId)
        .run();
    } else if (event.event === 'payment.failed') {
      await env.DB.prepare(
        "UPDATE orders SET payment_status = 'failed' WHERE razorpay_order_id = ? AND payment_status != 'paid'"
      )
        .bind(rzpOrderId)
        .run();
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}
