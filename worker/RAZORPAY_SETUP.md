# Razorpay Setup Guide — Shawarma Way

Is repository (`mumbrakausa/shawarma-way`) mein **frontend** ready hai (`razorpay.js`, `index.html`, `order.html`, `admin.html`).
Kyunki aapka backend **Cloudflare Worker (`shawarma-way-login.shawarmaway.workers.dev`)** is GitHub repo ke bahar hai, neeche ke 4 steps follow karke Worker mein Razorpay live karo.

> ⚠️ **Security Rule:** `RAZORPAY_KEY_SECRET` ya `RAZORPAY_WEBHOOK_SECRET` kabhi bhi frontend (`index.html`, `razorpay.js`), GitHub, ya chat mein paste mat karo. Sirf Cloudflare Worker **Secrets** mein rakho.

---

## Step 1: D1 Database mein 3 columns add karo

Cloudflare Dashboard → **Workers & Pages** → **D1** → apna database kholo → **Console** tab mein ye SQL run karo (ya `wrangler d1 execute <DB_NAME> --command "..."`):

```sql
ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT;
ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT;
ALTER TABLE orders ADD COLUMN paid_at TEXT;
```

Also make sure your existing `GET /orders/track` and `GET /admin/orders` queries select `razorpay_payment_id` (and optionally `name`, `phone` on `/orders/track` for Razorpay prefill) so it shows up on `order.html` and `admin.html`.

---

## Step 2: Cloudflare Worker Secrets add karo

Cloudflare Dashboard → **Workers & Pages** → **`shawarma-way-login`** → **Settings** → **Variables and Secrets** → **Add** (type: **Secret**):

| Name | Value |
|---|---|
| `RAZORPAY_KEY_ID` | Razorpay Dashboard se `rzp_test_...` (testing ke liye) ya `rzp_live_...` (live ke liye) |
| `RAZORPAY_KEY_SECRET` | Razorpay Dashboard se Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Optional (Step 4 webhook ke liye apna random secret string) |

CLI se bhi kar sakte ho:

```bash
wrangler secret put RAZORPAY_KEY_ID
wrangler secret put RAZORPAY_KEY_SECRET
wrangler secret put RAZORPAY_WEBHOOK_SECRET
```

---

## Step 3: Worker mein routes add karo

[`razorpay-handler.js`](./razorpay-handler.js) ko apne Worker project mein copy karo aur `fetch(request, env)` router mein ye 3 routes wire karo:

```js
import {
  handleRazorpayCreateOrder,
  handleRazorpayVerify,
  handleRazorpayWebhook
} from './razorpay-handler.js';

// Inside export default { async fetch(request, env) { ... } }
const url = new URL(request.url);

if (url.pathname === '/payments/razorpay/create-order' && request.method === 'POST') {
  return handleRazorpayCreateOrder(request, env, corsHeaders);
}

if (url.pathname === '/payments/razorpay/verify' && request.method === 'POST') {
  return handleRazorpayVerify(request, env, corsHeaders);
}

if (url.pathname === '/payments/razorpay/webhook' && request.method === 'POST') {
  return handleRazorpayWebhook(request, env);
}
```

> Note:
> - `corsHeaders` mein apna existing CORS config reuse karo (`Access-Control-Allow-Origin: https://shawarmaway.in`, headers `Content-Type, Authorization`, methods `GET,POST,PATCH,OPTIONS`).
> - Optional: `/store/status` ke response mein `razorpay_enabled: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)` bhejne se frontend `paymentMethod: 'Razorpay'` bhejega; uske bina bhi frontend backward-compatible `'UPI'` bhejta hai aur Razorpay bilkul sahi kaam karta hai!
> - Agar Worker ke `/orders` handler mein `paymentMethod` validation list hai, usmein `'Razorpay'` bhi allow kar dena (e.g. `['Cash on Delivery', 'UPI', 'Razorpay']`).

---

## Step 4: Razorpay Webhook setup (Recommended)

Agar customer UPI app (GPay/PhonePe) se pay karke browser band kar de, to webhook automatically order ko `paid` mark kar deta hai:

1. Razorpay Dashboard → **Settings** → **Webhooks** → **Add New Webhook**
2. **Webhook URL:** `https://shawarma-way-login.shawarmaway.workers.dev/payments/razorpay/webhook`
3. **Secret:** wahi value jo `RAZORPAY_WEBHOOK_SECRET` mein daali hai
4. **Active Events:** `payment.captured`, `order.paid`, `payment.failed`

---

## Testing Checklist (Test Mode pehle!)

1. Pehle **Test Keys** (`rzp_test_...`) Worker Secrets mein daal kar deploy karo.
2. `https://shawarmaway.in` par cart mein 1 item add karo → **Online Pay (UPI / Card / Wallet)** choose karo → **Pay Online & Order Karo →**.
3. Razorpay Test Checkout modal khulna chahiye; Test UPI (`success@razorpay`) ya test card se pay karo.
4. Confirm karo:
   - Order confirmation card green **✅ Payment Successful! Payment ID: pay_...** dikhaye.
   - `order.html` track link par **Paid ✓** badge aur Payment ID dikhe.
   - `admin.html` owner panel mein order **paid** badge + `razorpay_payment_id` ke saath dikhe.
5. Popup close karke cancel/dismiss test karo → **Pay ₹X via Razorpay** retry button dikhna chahiye.
6. Jab test pass ho jaye, Worker Secrets mein **Live Keys** (`rzp_live_...`) update karo aur dobara verify karo (frontend code change karne ki zarurat nahi!).
