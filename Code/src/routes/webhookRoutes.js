const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const User = require('../models/User');
const Settings = require('../models/Settings');
const mongoose = require('mongoose');
const axios = require('axios');

/**
 * Helper to activate user subscription securely with replay prevention
 */
async function activateUserSubscription({ userId, planId, paymentMethod, amountPaid, transactionId }) {
  try {
    if (!userId || !planId) return null;
    if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(planId)) {
      console.warn(`[Webhook] Invalid userId or planId received: ${userId}, ${planId}`);
      return null;
    }

    // Replay prevention
    if (transactionId) {
      const existing = await Subscription.findOne({ transactionId });
      if (existing) {
        console.log(`[Webhook] Transaction ${transactionId} already processed. Skipping duplicate.`);
        return existing;
      }
    }

    const plan = await Plan.findById(planId);
    if (!plan) return null;

    await Subscription.updateMany(
      { user: userId, status: 'active' },
      { status: 'canceled' }
    );

    const startDate = new Date();
    const endDate = new Date();
    if (plan.interval === 'month') {
      const days = plan.durationDays || 30;
      endDate.setDate(endDate.getDate() + days);
    } else if (plan.interval === 'year') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 99);
    }

    const subscription = await Subscription.create({
      user: userId,
      plan: plan._id,
      status: 'active',
      startDate,
      endDate,
      paymentMethod,
      transactionId: transactionId || '',
      amountPaid: amountPaid || plan.price,
    });

    await User.findByIdAndUpdate(userId, {
      isVip: true,
      vipExpire: endDate,
      vipExpireAt: endDate,
      plan: plan._id,
      planExpire: endDate,
      currentPlan: {
        name: plan.name,
        price: plan.price,
        interval: plan.interval,
        maxScreens: plan.maxScreens || 1,
        maxProfiles: plan.maxProfiles || 5,
        resolution: plan.resolution || '1080p',
      },
    });

    console.log(`[Webhook] Activated ${plan.name} VIP for user ${userId} via ${paymentMethod} (Tx: ${transactionId})`);
    return subscription;
  } catch (err) {
    console.error('[Webhook activateUserSubscription Error]:', err.message);
    return null;
  }
}

/**
 * Helper to obtain PayPal REST API OAuth2 Access Token
 */
async function getPayPalAccessToken(settings) {
  const clientId = settings.paypalClientId || process.env.PAYPAL_CLIENT_ID;
  const clientSecret = settings.paypalSecretKey || process.env.PAYPAL_SECRET_KEY || process.env.PAYPAL_SECRET;
  const mode = settings.paypalMode || process.env.PAYPAL_MODE || 'sandbox';

  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials not configured.');
  }

  const paypalBase = mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const authHeader = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const res = await axios.post(
    `${paypalBase}/v1/oauth2/token`,
    'grant_type=client_credentials',
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: authHeader,
      },
      timeout: 10000,
    }
  );

  return { token: res.data.access_token, paypalBase };
}

// =============================================================================
// Stripe Webhook Handler (HMAC verification requires raw body)
// =============================================================================
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const settings = (await Settings.findOne()) || {};
    const stripeSecretKey = settings.stripeSecretKey || process.env.STRIPE_SECRET_KEY;
    const webhookSecret = settings.stripeWebhookSecret || process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripeSecretKey || !webhookSecret) {
      console.warn('[Stripe Webhook] Webhook ignored: Stripe credentials not configured.');
      return res.status(400).json({ error: 'Stripe webhook secret is not configured on server.' });
    }

    if (!sig) {
      console.warn('[Stripe Webhook] Request rejected: missing stripe-signature header.');
      return res.status(400).json({ error: 'Missing stripe-signature header.' });
    }

    const stripeClient = require('stripe')(stripeSecretKey);
    let event;

    try {
      event = stripeClient.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      console.error(`[Stripe Webhook Signature Verification Failed]: ${err.message}`);
      return res.status(400).send(`Webhook Signature Verification Failed: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      let reference = null;
      try {
        reference = session.client_reference_id ? JSON.parse(session.client_reference_id) : null;
      } catch (_) {}

      // Handle coin purchases
      if (reference && reference.type === 'coin_purchase' && reference.userId && reference.coins) {
        try {
          const user = await User.findById(reference.userId);
          if (user) {
            user.coins = (user.coins || 0) + reference.coins;
            await user.save();
            console.log(`[Stripe Webhook] Credited ${reference.coins} coins to user ${reference.userId}`);
          }
        } catch (coinErr) {
          console.error('[Stripe Webhook Coin Error]:', coinErr.message);
        }
      }
      // Handle plan subscriptions
      else if (reference && reference.userId && reference.planId) {
        await activateUserSubscription({
          userId: reference.userId,
          planId: reference.planId,
          paymentMethod: 'stripe',
          amountPaid: session.amount_total ? session.amount_total / 100 : 0,
          transactionId: session.id,
        });
      }
    }

    res.status(200).json({ received: true });
  }
);

// Body parsers for remaining endpoints
router.use(express.json());
router.use(express.urlencoded({ extended: true }));

// =============================================================================
// PayPal Webhook Handler (REST API verification)
// =============================================================================
router.post('/paypal', async (req, res) => {
  try {
    const transmissionId = req.headers['paypal-transmission-id'];
    const transmissionTime = req.headers['paypal-transmission-time'];
    const certUrl = req.headers['paypal-cert-url'];
    const authAlgo = req.headers['paypal-auth-algo'];
    const transmissionSig = req.headers['paypal-transmission-sig'];

    if (!transmissionId || !transmissionSig || !certUrl || !authAlgo) {
      console.warn('[PayPal Webhook] Rejected: Missing required PayPal transmission headers.');
      return res.status(400).json({ success: false, message: 'Invalid or missing PayPal webhook headers.' });
    }

    const settings = (await Settings.findOne()) || {};
    const webhookId = settings.paypalWebhookId || process.env.PAYPAL_WEBHOOK_ID;

    if (!webhookId) {
      console.warn('[PayPal Webhook] PayPal Webhook ID not configured in admin settings.');
      return res.status(400).json({ success: false, message: 'PayPal Webhook ID not configured on server.' });
    }

    // Cryptographic validation with PayPal REST API
    const { token, paypalBase } = await getPayPalAccessToken(settings);

    const verificationResponse = await axios.post(
      `${paypalBase}/v1/notifications/verify-webhook-signature`,
      {
        transmission_id: transmissionId,
        transmission_time: transmissionTime,
        cert_url: certUrl,
        auth_algo: authAlgo,
        transmission_sig: transmissionSig,
        webhook_id: webhookId,
        webhook_event: req.body,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    if (verificationResponse.data?.verification_status !== 'SUCCESS') {
      console.warn(`[PayPal Webhook] Signature verification failed: status is ${verificationResponse.data?.verification_status}`);
      return res.status(400).json({ success: false, message: 'PayPal signature verification failed.' });
    }

    const event = req.body;
    console.log('[PayPal Webhook Cryptographically Verified]:', event.event_type);

    if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED' || event.event_type === 'CHECKOUT.ORDER.APPROVED') {
      const customId =
        event.resource?.custom_id ||
        event.resource?.purchase_units?.[0]?.custom_id ||
        event.resource?.payments?.captures?.[0]?.custom_id;

      if (customId) {
        try {
          const { userId, planId } = JSON.parse(customId);
          await activateUserSubscription({
            userId,
            planId,
            paymentMethod: 'paypal',
            amountPaid: parseFloat(event.resource?.amount?.value || 0),
            transactionId: event.resource?.id,
          });
        } catch (e) {
          console.warn('[PayPal Webhook] Could not parse custom_id JSON:', customId);
        }
      }
    }

    res.status(200).json({ success: true, message: 'PayPal webhook verified and processed' });
  } catch (err) {
    console.error('[PayPal Webhook Error]:', err.response?.data || err.message);
    res.status(400).json({ success: false, error: err.message });
  }
});

module.exports = router;
