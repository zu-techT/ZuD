const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const Settings = require('../models/Settings');
const OfflinePayment = require('../models/OfflinePayment');
const axios = require('axios');

/**
 * Helper to calculate plan expiration date
 */
function calculatePlanExpiration(plan) {
  const startDate = new Date();
  const endDate = new Date();
  if (plan.interval === 'month') {
    const days = plan.durationDays || 30;
    endDate.setDate(endDate.getDate() + days);
  } else if (plan.interval === 'year') {
    endDate.setFullYear(endDate.getFullYear() + 1);
  } else {
    endDate.setFullYear(endDate.getFullYear() + 99); // lifetime
  }
  return { startDate, endDate };
}

/**
 * Helper to obtain PayPal REST API OAuth2 Access Token
 */
async function getPayPalAccessToken(settings) {
  const clientId = settings.paypalClientId || process.env.PAYPAL_CLIENT_ID;
  const clientSecret = settings.paypalSecretKey || process.env.PAYPAL_SECRET_KEY || process.env.PAYPAL_SECRET;
  const mode = settings.paypalMode || process.env.PAYPAL_MODE || 'sandbox';

  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials are not configured on the server.');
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

/**
 * @desc    Get all public subscription plans
 * @route   GET /api/v1/subscriptions/plans
 * @access  Public
 */
exports.getPlans = async (req, res, next) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ price: 1 });
    const settings = (await Settings.findOne()) || {};
    res.status(200).json({
      success: true,
      count: plans.length,
      data: plans,
      freePlan: settings.freePlanConfig || {
        name: 'Free / Guest Tier',
        maxProfiles: 2,
        maxScreens: 1,
        resolution: '720p HD',
        adFree: false,
        canDownload: false,
        features: [
          '720p Standard Resolution',
          'Stream on 1 Screen at a time',
          'Up to 2 User Profiles',
          'Standard Content Library',
          'Ad-Supported Viewing Experience',
        ],
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Subscribe to a plan (Stripe, PayPal, Free Tier)
 * @route   POST /api/v1/subscriptions/subscribe
 * @access  Private
 */
exports.subscribe = async (req, res, next) => {
  try {
    const { planId, paymentMethod = 'stripe' } = req.body;

    const plan = await Plan.findById(planId);
    if (!plan || !plan.isActive) {
      return res.status(404).json({ success: false, message: 'Plan not found or inactive' });
    }

    const settings = (await Settings.findOne()) || {};
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    // Free plan instant activation
    if (plan.price === 0 || !plan.price) {
      const { startDate, endDate } = calculatePlanExpiration(plan);

      await Subscription.updateMany(
        { user: req.user.id, status: 'active' },
        { status: 'canceled' }
      );

      const subscription = await Subscription.create({
        user: req.user.id,
        plan: plan._id,
        status: 'active',
        startDate,
        endDate,
        paymentMethod: 'free',
        amountPaid: 0,
      });

      await User.findByIdAndUpdate(req.user.id, {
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

      return res.status(200).json({
        success: true,
        message: `Activated free ${plan.name} plan successfully`,
        data: subscription,
      });
    }

    // Stripe checkout session
    if (paymentMethod === 'stripe' || paymentMethod === 'card') {
      const stripeSecretKey = settings.stripeSecretKey || process.env.STRIPE_SECRET_KEY;

      if (!stripeSecretKey || !stripeSecretKey.startsWith('sk_')) {
        return res.status(503).json({
          success: false,
          message: 'Stripe gateway is currently not configured or disabled by the administrator.',
        });
      }

      const stripeClient = require('stripe')(stripeSecretKey);

      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        success_url: `${baseUrl}/payment-callback?status=success&session_id={CHECKOUT_SESSION_ID}&plan_id=${plan._id}`,
        cancel_url: `${baseUrl}/payment-callback?status=cancel&session_id={CHECKOUT_SESSION_ID}&plan_id=${plan._id}`,
        customer_email: req.user.email,
        client_reference_id: JSON.stringify({ userId: req.user.id.toString(), planId: plan._id.toString() }),
        line_items: [
          {
            price_data: {
              currency: (settings.currency || 'usd').toLowerCase(),
              product_data: {
                name: `Dramora ${plan.name} Plan`,
                description: plan.description || 'VIP Streaming Access',
              },
              unit_amount: Math.round(plan.price * 100),
            },
            quantity: 1,
          },
        ],
      });

      return res.status(200).json({
        success: true,
        message: 'Stripe checkout session created',
        data: {
          sessionId: session.id,
          url: session.url,
        },
      });
    }

    // PayPal checkout order
    if (paymentMethod === 'paypal') {
      try {
        const { token, paypalBase } = await getPayPalAccessToken(settings);
        const currency = (settings.currency || 'USD').toUpperCase();

        const orderPayload = {
          intent: 'CAPTURE',
          purchase_units: [
            {
              amount: {
                currency_code: currency,
                value: plan.price.toFixed(2),
              },
              description: `Dramora ${plan.name} Subscription`,
              custom_id: JSON.stringify({
                userId: req.user.id.toString(),
                planId: plan._id.toString(),
              }),
            },
          ],
          application_context: {
            return_url: `${baseUrl}/payment-callback?status=success&gateway=paypal&plan_id=${plan._id}`,
            cancel_url: `${baseUrl}/payment-callback?status=cancel&gateway=paypal&plan_id=${plan._id}`,
            brand_name: settings.siteName || 'Dramora',
            user_action: 'PAY_NOW',
          },
        };

        const orderRes = await axios.post(`${paypalBase}/v2/checkout/orders`, orderPayload, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        });

        const approveLink = orderRes.data.links?.find((l) => l.rel === 'approve');
        if (!approveLink) {
          return res.status(500).json({ success: false, message: 'Failed to retrieve PayPal approval URL.' });
        }

        return res.status(200).json({
          success: true,
          message: 'PayPal checkout order created successfully',
          data: {
            orderId: orderRes.data.id,
            url: approveLink.href,
          },
        });
      } catch (paypalErr) {
        console.error('[PayPal Subscribe Error]:', paypalErr.response?.data || paypalErr.message);
        return res.status(503).json({
          success: false,
          message: 'PayPal gateway is currently unavailable or improperly configured.',
        });
      }
    }

    // Fallback for unsupported payment methods
    return res.status(400).json({
      success: false,
      message: 'Selected payment method is unsupported or currently disabled. Please use Credit Card (Stripe), PayPal, or Offline Bank Transfer.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify Stripe payment session and activate VIP
 *          - Strictly bound to authenticated user
 *          - Checked against session replay / reuse
 * @route   GET /api/v1/subscriptions/verify-session/:sessionId
 * @access  Private (Authenticated)
 */
exports.verifySession = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ success: false, message: 'Session ID is required' });
    }

    // Verify session has not already been processed
    const alreadyRedeemed = await Subscription.findOne({ transactionId: sessionId });
    if (alreadyRedeemed) {
      return res.status(400).json({
        success: false,
        message: 'This payment session has already been redeemed.',
      });
    }

    const settings = (await Settings.findOne()) || {};
    const stripeSecretKey = settings.stripeSecretKey || process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      return res.status(503).json({ success: false, message: 'Stripe is not configured on the server.' });
    }

    const stripeClient = require('stripe')(stripeSecretKey);
    const session = await stripeClient.checkout.sessions.retrieve(sessionId);

    // Verify payment status with Stripe
    if (session.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment has not been completed or verified by Stripe.',
      });
    }

    // Verify buyer ownership
    let clientRef = {};
    try {
      clientRef = JSON.parse(session.client_reference_id || '{}');
    } catch (_) {}

    if (!clientRef.userId || clientRef.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: This payment session does not belong to your account.',
      });
    }

    const planId = clientRef.planId;
    const plan = await Plan.findById(planId);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Referenced subscription plan not found.' });
    }

    // Prevent race conditions
    const raceCheck = await Subscription.findOne({ transactionId: session.id });
    if (raceCheck) {
      return res.status(400).json({ success: false, message: 'This payment session has already been redeemed.' });
    }

    // Activate subscription
    const { startDate, endDate } = calculatePlanExpiration(plan);

    await Subscription.updateMany(
      { user: req.user.id, status: 'active' },
      { status: 'canceled' }
    );

    const subscription = await Subscription.create({
      user: req.user.id,
      plan: plan._id,
      status: 'active',
      startDate,
      endDate,
      paymentMethod: 'stripe',
      transactionId: session.id,
      amountPaid: session.amount_total ? session.amount_total / 100 : plan.price,
    });

    await User.findByIdAndUpdate(req.user.id, {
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

    return res.status(200).json({
      success: true,
      message: 'Plan activated successfully',
      data: {
        subscription,
        planName: plan.name,
        expiresAt: endDate,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Capture PayPal Order and activate VIP
 *          - Strictly verified with PayPal REST API
 *          - Bound to authenticated user
 * @route   POST /api/v1/subscriptions/paypal/capture-order
 * @access  Private (Authenticated)
 */
exports.capturePayPalOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'PayPal Order ID is required.' });
    }

    // Replay check
    const alreadyRedeemed = await Subscription.findOne({ transactionId: orderId });
    if (alreadyRedeemed) {
      return res.status(400).json({ success: false, message: 'This payment order has already been redeemed.' });
    }

    const settings = (await Settings.findOne()) || {};
    const { token, paypalBase } = await getPayPalAccessToken(settings);

    // Call PayPal capture endpoint
    const captureRes = await axios.post(
      `${paypalBase}/v2/checkout/orders/${orderId}/capture`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    const captureData = captureRes.data;
    if (captureData.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: `PayPal payment not completed. Current status: ${captureData.status}`,
      });
    }

    // Parse custom_id
    const customIdStr =
      captureData.purchase_units?.[0]?.payments?.captures?.[0]?.custom_id ||
      captureData.purchase_units?.[0]?.custom_id;

    let customRef = {};
    try {
      customRef = JSON.parse(customIdStr || '{}');
    } catch (_) {}

    if (!customRef.userId || customRef.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: PayPal transaction does not belong to your account.',
      });
    }

    const plan = await Plan.findById(customRef.planId);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Referenced plan not found.' });
    }

    const { startDate, endDate } = calculatePlanExpiration(plan);

    await Subscription.updateMany(
      { user: req.user.id, status: 'active' },
      { status: 'canceled' }
    );

    const subscription = await Subscription.create({
      user: req.user.id,
      plan: plan._id,
      status: 'active',
      startDate,
      endDate,
      paymentMethod: 'paypal',
      transactionId: orderId,
      amountPaid: parseFloat(captureData.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || plan.price),
    });

    await User.findByIdAndUpdate(req.user.id, {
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

    return res.status(200).json({
      success: true,
      message: 'Subscription activated successfully',
      data: {
        subscription,
        planName: plan.name,
        expiresAt: endDate,
      },
    });
  } catch (error) {
    console.error('[PayPal Capture Error]:', error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: error.response?.data?.message || 'Failed to capture PayPal payment.',
    });
  }
};

/**
 * @desc    Get current user subscription
 * @route   GET /api/v1/subscriptions/me
 * @access  Private
 */
exports.getMySubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.user.id,
      status: 'active',
      endDate: { $gt: new Date() },
    }).populate('plan');

    res.status(200).json({
      success: true,
      hasActiveSubscription: !!subscription,
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel active subscription
 * @route   POST /api/v1/subscriptions/cancel
 * @access  Private
 */
exports.cancelSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOneAndUpdate(
      { user: req.user.id, status: 'active' },
      { status: 'canceled' },
      { new: true }
    );

    if (!subscription) {
      return res.status(404).json({ success: false, message: 'No active subscription found' });
    }

    res.status(200).json({
      success: true,
      message: 'Subscription has been canceled',
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Create new plan
 * @route   POST /api/v1/subscriptions/admin/plans
 * @access  Private (Admin only)
 */
exports.createPlan = async (req, res, next) => {
  try {
    const plan = await Plan.create(req.body);
    res.status(201).json({ success: true, message: 'Plan created successfully', data: plan });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Update plan
 * @route   PUT /api/v1/subscriptions/admin/plans/:id
 * @access  Private (Admin only)
 */
exports.updatePlan = async (req, res, next) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ success: true, message: 'Plan updated', data: plan });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Delete plan
 * @route   DELETE /api/v1/subscriptions/admin/plans/:id
 * @access  Private (Admin only)
 */
exports.deletePlan = async (req, res, next) => {
  try {
    await Plan.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Plan deleted', data: {} });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Update Default Free / Non-VIP Plan Configuration
 * @route   PUT /api/v1/subscriptions/admin/free-plan
 * @access  Private (Admin only)
 */
exports.updateFreePlanConfig = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    settings.freePlanConfig = {
      ...(settings.freePlanConfig ? settings.freePlanConfig.toObject() : {}),
      ...req.body,
    };
    await settings.save();
    res.status(200).json({
      success: true,
      message: 'Default Free Plan configuration updated successfully',
      data: settings.freePlanConfig,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Get all subscriptions
 * @route   GET /api/v1/subscriptions/admin/all
 * @access  Private (Admin only)
 */
exports.getAllSubscriptions = async (req, res, next) => {
  try {
    const subs = await Subscription.find()
      .populate('user', 'name email')
      .populate('plan', 'name price interval')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: subs.length, data: subs });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit Offline / Manual Payment proof
 * @route   POST /api/v1/subscriptions/offline-payment
 * @access  Private
 */
exports.submitOfflinePayment = async (req, res, next) => {
  try {
    const { planId, method, methodName, methodLogo, transactionRef, senderName, notes, receiptUrl } = req.body;
    if (!planId) {
      return res.status(400).json({ success: false, message: 'Plan ID is required.' });
    }
    if (!transactionRef && !receiptUrl) {
      return res.status(400).json({ success: false, message: 'Please provide a transaction reference or upload a receipt file.' });
    }

    const plan = await Plan.findById(planId);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found.' });
    }

    const payment = await OfflinePayment.create({
      user: req.user.id,
      plan: plan._id,
      method: method || 'manual',
      methodName: methodName || method || 'Manual Bank Transfer',
      methodLogo: methodLogo || '',
      amount: plan.price,
      transactionRef: transactionRef || '',
      senderName: senderName || '',
      notes: notes || '',
      receiptUrl: receiptUrl || '',
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Payment proof submitted successfully. Your subscription will be activated upon admin verification.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's offline payment proofs
 * @route   GET /api/v1/subscriptions/my-offline-payments
 * @access  Private
 */
exports.getMyOfflinePayments = async (req, res, next) => {
  try {
    const payments = await OfflinePayment.find({ user: req.user.id })
      .populate('plan', 'name price interval')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Get all offline payment proofs
 * @route   GET /api/v1/subscriptions/admin/offline-payments
 * @access  Private (Admin only)
 */
exports.getAdminOfflinePayments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};

    const payments = await OfflinePayment.find(filter)
      .populate('user', 'name email avatar')
      .populate('plan', 'name price interval')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Approve offline payment and activate VIP
 * @route   PUT /api/v1/subscriptions/admin/offline-payments/:id/approve
 * @access  Private (Admin only)
 */
exports.approveOfflinePayment = async (req, res, next) => {
  try {
    const payment = await OfflinePayment.findById(req.params.id).populate('plan');
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Offline payment record not found.' });
    }
    if (payment.status === 'approved') {
      return res.status(400).json({ success: false, message: 'This payment has already been approved.' });
    }

    payment.status = 'approved';
    payment.adminNotes = req.body.adminNotes || 'Approved by administrator';
    payment.reviewedBy = req.user.id;
    payment.reviewedAt = new Date();
    await payment.save();

    const plan = payment.plan;
    const { startDate, endDate } = calculatePlanExpiration(plan);

    await Subscription.updateMany(
      { user: payment.user, status: 'active' },
      { status: 'canceled' }
    );

    const subscription = await Subscription.create({
      user: payment.user,
      plan: plan._id,
      status: 'active',
      startDate,
      endDate,
      paymentMethod: 'offline',
      amountPaid: payment.amount,
      notes: `Offline payment ref: ${payment.transactionRef}`,
    });

    await User.findByIdAndUpdate(payment.user, {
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

    res.status(200).json({
      success: true,
      message: 'Payment approved and VIP subscription activated for user.',
      data: { payment, subscription },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin: Reject offline payment
 * @route   PUT /api/v1/subscriptions/admin/offline-payments/:id/reject
 * @access  Private (Admin only)
 */
exports.rejectOfflinePayment = async (req, res, next) => {
  try {
    const payment = await OfflinePayment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Offline payment record not found.' });
    }

    payment.status = 'rejected';
    payment.adminNotes = req.body.adminNotes || 'Payment rejected by administrator.';
    payment.reviewedBy = req.user.id;
    payment.reviewedAt = new Date();
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Offline payment has been rejected.',
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// COIN ECONOMY CONTROLLERS
// =============================================================================

const COIN_PACKAGES = [
  { id: 'coin_pack_100', name: 'Starter Coin Pack', coins: 100, price: 1.99, badge: 'Popular' },
  { id: 'coin_pack_300', name: 'Value Drama Pack', coins: 300, price: 4.99, badge: '+15% Bonus' },
  { id: 'coin_pack_700', name: 'Binge-Watcher Pack', coins: 700, price: 9.99, badge: '+25% Bonus' },
  { id: 'coin_pack_1500', name: 'Ultra Drama Pack', coins: 1500, price: 19.99, badge: 'Best Value' },
];

/**
 * @desc    Get Available Coin Packages for Short Dramas
 * @route   GET /api/v1/subscriptions/coins/packages
 * @access  Public
 */
exports.getCoinPackages = async (req, res) => {
  res.status(200).json({
    success: true,
    data: COIN_PACKAGES,
  });
};

/**
 * @desc    Claim Daily Free Coins (Once every 24 hours)
 * @route   POST /api/v1/subscriptions/coins/claim-daily
 * @access  Private
 */
exports.claimDailyCoins = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const now = new Date();
    const lastClaim = user.lastDailyCoinClaim ? new Date(user.lastDailyCoinClaim) : null;
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

    if (lastClaim && now - lastClaim < TWENTY_FOUR_HOURS) {
      const waitMs = TWENTY_FOUR_HOURS - (now - lastClaim);
      const waitHours = Math.ceil(waitMs / (1000 * 60 * 60));
      return res.status(400).json({
        success: false,
        message: `Daily reward already claimed. Please return in ${waitHours} hour(s).`,
        nextAvailableAt: new Date(lastClaim.getTime() + TWENTY_FOUR_HOURS),
      });
    }

    const DAILY_BONUS_COINS = 25;
    user.coins = (user.coins || 0) + DAILY_BONUS_COINS;
    user.lastDailyCoinClaim = now;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Successfully claimed ${DAILY_BONUS_COINS} daily bonus coins`,
      coinsAdded: DAILY_BONUS_COINS,
      totalCoins: user.coins,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Purchase Coins using Stripe Checkout
 * @route   POST /api/v1/subscriptions/coins/purchase
 * @access  Private
 */
exports.purchaseCoins = async (req, res, next) => {
  try {
    const { packageId } = req.body;
    const pack = COIN_PACKAGES.find((p) => p.id === packageId);
    if (!pack) {
      return res.status(404).json({ success: false, message: 'Coin package not found.' });
    }

    const settings = (await Settings.findOne()) || {};
    const stripeSecretKey = settings.stripeSecretKey || process.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey || !stripeSecretKey.startsWith('sk_')) {
      return res.status(503).json({
        success: false,
        message: 'Coin purchases are currently disabled (Stripe is not configured).',
      });
    }

    const stripeClient = require('stripe')(stripeSecretKey);
    const baseUrl = `${req.protocol}://${req.get('host')}`;

    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      success_url: `${baseUrl}/payment-callback?status=success&type=coin&package_id=${pack.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/payment-callback?status=cancel`,
      customer_email: req.user.email,
      client_reference_id: JSON.stringify({
        type: 'coin_purchase',
        userId: req.user.id.toString(),
        coins: pack.coins,
        packageId: pack.id,
      }),
      line_items: [
        {
          price_data: {
            currency: (settings.currency || 'usd').toLowerCase(),
            product_data: {
              name: `Dramora: ${pack.name} (${pack.coins} Coins)`,
              description: 'Unlock premium vertical short drama episodes on Dramora.',
            },
            unit_amount: Math.round(pack.price * 100),
          },
          quantity: 1,
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Checkout session created for coins',
      data: {
        sessionId: session.id,
        url: session.url,
      },
    });
  } catch (error) {
    next(error);
  }
};
