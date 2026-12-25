/* Shawarma Way Razorpay Standard Checkout helper v1 */
(function () {
  var API = 'https://shawarma-way-login.shawarmaway.workers.dev';
  var SDK_URL = 'https://checkout.razorpay.com/v1/checkout.js';
  var sdkPromise = null;

  function loadSdk() {
    if (window.Razorpay) return Promise.resolve(window.Razorpay);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + SDK_URL + '"]');
      if (existing) {
        existing.addEventListener('load', function () {
          if (window.Razorpay) resolve(window.Razorpay);
          else reject(new Error('Razorpay SDK load nahi hua.'));
        });
        existing.addEventListener('error', function () {
          sdkPromise = null;
          reject(new Error('Razorpay SDK load nahi hua. Internet check karo.'));
        });
        return;
      }
      var s = document.createElement('script');
      s.src = SDK_URL;
      s.async = true;
      s.onload = function () {
        if (window.Razorpay) resolve(window.Razorpay);
        else {
          sdkPromise = null;
          reject(new Error('Razorpay SDK load nahi hua.'));
        }
      };
      s.onerror = function () {
        sdkPromise = null;
        reject(new Error('Razorpay SDK load nahi hua. Internet check karo.'));
      };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  function postJson(path, body) {
    var headers = { 'Content-Type': 'application/json' };
    try {
      var tok = (window.__swToken && window.__swToken()) || localStorage.getItem('sw_token') || '';
      if (tok) headers.Authorization = 'Bearer ' + tok;
    } catch (e) {}
    return fetch(API + path, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
        return { status: r.status, ok: r.ok, data: data };
      });
    });
  }

  /**
   * Launch Razorpay Standard Checkout for an existing Shawarma Way order.
   * Server computes the payable amount from D1 using order_code + track_token.
   *
   * opts: {
   *   orderCode: string,
   *   trackToken: string,
   *   total: number,
   *   customer: { name?: string, phone?: string, email?: string },
   *   onSuccess: function(result),
   *   onPending: function(info)   // { status, message, fallback }
   * }
   */
  function startPayment(opts) {
    opts = opts || {};
    var onSuccess = typeof opts.onSuccess === 'function' ? opts.onSuccess : function () {};
    var onPending = typeof opts.onPending === 'function' ? opts.onPending : function () {};

    if (!opts.orderCode || !opts.trackToken) {
      onPending({ status: 'error', message: 'Order details missing hain.', fallback: true });
      return Promise.resolve({ ok: false, status: 'error', fallback: true });
    }

    var sdkLoad = loadSdk().catch(function (err) {
      return { __sdkError: err };
    });

    var createReq = postJson('/payments/razorpay/create-order', {
      order_code: opts.orderCode,
      track_token: opts.trackToken
    }).catch(function () {
      return { status: 0, ok: false, data: null };
    });

    return Promise.all([sdkLoad, createReq]).then(function (results) {
      var sdkRes = results[0];
      var apiRes = results[1];

      // Graceful fallback when Worker endpoint is not deployed yet or Razorpay is not configured
      if (!apiRes.ok || !apiRes.data || !apiRes.data.ok) {
        var errMsg = (apiRes.data && apiRes.data.error) || '';
        var isEndpointMissing = apiRes.status === 0 || apiRes.status === 404 || apiRes.status === 405 || apiRes.status === 501 || apiRes.status === 503;
        if (apiRes.data && apiRes.data.already_paid) {
          onSuccess({
            ok: true,
            payment_status: 'paid',
            order_code: opts.orderCode,
            razorpay_payment_id: apiRes.data.razorpay_payment_id || ''
          });
          return { ok: true, status: 'paid' };
        }
        var msg = isEndpointMissing
          ? 'Online payment abhi setup ho raha hai — WhatsApp par UPI link/QR se pay kar sakte ho.'
          : (errMsg || 'Razorpay order create nahi hua. Dobara try karo ya WhatsApp par UPI se pay karo.');
        onPending({ status: isEndpointMissing ? 'unavailable' : 'error', message: msg, fallback: true });
        return { ok: false, status: isEndpointMissing ? 'unavailable' : 'error', fallback: true, message: msg };
      }

      if (sdkRes && sdkRes.__sdkError) {
        var sdkMsg = sdkRes.__sdkError.message || 'Razorpay popup load nahi hua.';
        onPending({ status: 'error', message: sdkMsg, fallback: true });
        return { ok: false, status: 'error', fallback: true, message: sdkMsg };
      }

      var data = apiRes.data;
      if (!data.key_id || !data.razorpay_order_id || !data.amount) {
        var badMsg = 'Payment configuration incomplete hai. WhatsApp par UPI se pay karo.';
        onPending({ status: 'unavailable', message: badMsg, fallback: true });
        return { ok: false, status: 'unavailable', fallback: true, message: badMsg };
      }

      return new Promise(function (resolve) {
        var settled = false;
        function finishPending(info) {
          if (settled) return;
          settled = true;
          onPending(info);
          resolve({ ok: false, status: info.status, fallback: !!info.fallback, message: info.message });
        }

        var cust = opts.customer || {};
        if (!cust.email && window.__swCust) {
          try {
            var loggedIn = window.__swCust();
            if (loggedIn && loggedIn.email) cust = Object.assign({}, cust, { email: loggedIn.email });
          } catch (e) {}
        }

        var contact = String(cust.phone || '').replace(/\D/g, '').slice(-10);
        var rzpOptions = {
          key: data.key_id,
          amount: data.amount,
          currency: data.currency || 'INR',
          name: 'Shawarma Way',
          description: 'Order ' + opts.orderCode,
          image: 'https://shawarmaway.in/images/icon-192.png',
          order_id: data.razorpay_order_id,
          prefill: {
            name: cust.name || '',
            contact: contact ? ('+91' + contact) : '',
            email: cust.email || ''
          },
          notes: {
            order_code: opts.orderCode
          },
          theme: {
            color: '#d97a06'
          },
          modal: {
            ondismiss: function () {
              finishPending({
                status: 'dismissed',
                message: 'Payment cancel ho gaya. Aapka order save hai — neeche se dobara pay kar sakte ho ya WhatsApp par confirm karo.',
                fallback: true
              });
            }
          },
          handler: function (response) {
            if (settled) return;
            settled = true;
            if (typeof opts.onVerifying === 'function') opts.onVerifying();
            postJson('/payments/razorpay/verify', {
              order_code: opts.orderCode,
              track_token: opts.trackToken,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            }).then(function (vRes) {
              if (vRes.ok && vRes.data && vRes.data.ok) {
                onSuccess(vRes.data);
                resolve({ ok: true, status: 'paid', data: vRes.data });
              } else {
                var vErr = (vRes.data && vRes.data.error) || 'Payment verify nahi hua. Agar paisa kata ho to Payment ID ke saath WhatsApp par message karo.';
                var failInfo = {
                  status: 'verify_failed',
                  payment_id: response.razorpay_payment_id || '',
                  message: vErr,
                  fallback: true
                };
                onPending(failInfo);
                resolve({ ok: false, status: 'verify_failed', message: vErr, fallback: true });
              }
            }).catch(function () {
              var netInfo = {
                status: 'verify_network_error',
                payment_id: response.razorpay_payment_id || '',
                message: 'Network problem ki wajah se verification pending hai. Payment ID: ' + (response.razorpay_payment_id || '') + ' — thodi der mein track page refresh karo ya WhatsApp par bhejo.',
                fallback: true
              };
              onPending(netInfo);
              resolve({ ok: false, status: 'verify_network_error', message: netInfo.message, fallback: true });
            });
          }
        };

        var rzp = new window.Razorpay(rzpOptions);
        rzp.on('payment.failed', function (resp) {
          var desc = (resp && resp.error && (resp.error.description || resp.error.reason)) || 'Payment fail ho gaya.';
          finishPending({
            status: 'failed',
            message: 'Payment fail: ' + desc + ' — dobara try karo ya WhatsApp par UPI se pay karo.',
            fallback: true
          });
        });
        rzp.open();
      });
    });
  }

  function isOnlinePaymentMethod(method) {
    if (!method) return false;
    var m = String(method).toLowerCase();
    return m === 'razorpay' || m === 'upi' || m === 'online';
  }

  function paymentLabel(method) {
    if (!method) return 'Cash on Delivery';
    var m = String(method).toLowerCase();
    if (m === 'razorpay' || m === 'online') return 'Online Pay (Razorpay)';
    if (m === 'upi') return 'Online Pay (UPI / Razorpay)';
    return method;
  }

  function statusLabel(status) {
    if (status === 'paid') return 'Paid ✓';
    if (status === 'failed') return 'Payment Failed';
    if (status === 'pending_upi' || status === 'pending_online' || status === 'pending') return 'Payment Pending';
    return status || 'Pending';
  }

  window.__swRazorpay = {
    API: API,
    loadSdk: loadSdk,
    startPayment: startPayment,
    isOnlinePaymentMethod: isOnlinePaymentMethod,
    paymentLabel: paymentLabel,
    statusLabel: statusLabel
  };
})();
