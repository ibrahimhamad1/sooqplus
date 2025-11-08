const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const PaymentMethod = require('../models/PaymentMethod');
const User = require('../models/User');
const Ad = require('../models/Ad');
const PromotionPlan = require('../models/PromotionPlan');
const VerificationPlan = require('../models/VerificationPlan');
const { authenticate } = require('../middleware/auth');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('paypal-rest-sdk');

// Configure PayPal
paypal.configure({
  mode: process.env.PAYPAL_MODE || 'sandbox',
  client_id: process.env.PAYPAL_CLIENT_ID || '',
  client_secret: process.env.PAYPAL_CLIENT_SECRET || ''
});

// Create payment
router.post('/create', authenticate, async (req, res) => {
  try {
    const { type, amount, paymentMethodId, relatedId, gateway = 'manual' } = req.body;

    const paymentMethod = await PaymentMethod.findById(paymentMethodId);
    if (!paymentMethod || !paymentMethod.isEnabled) {
      return res.status(400).json({ error: 'طريقة الدفع غير متاحة' });
    }

    let finalAmount = amount;
    let relatedPlan = null;

    // Get plan if needed
    if (type === 'promotion' && relatedId) {
      relatedPlan = await PromotionPlan.findById(relatedId);
      if (!relatedPlan) {
        return res.status(404).json({ error: 'خطة الترويج غير موجودة' });
      }
      finalAmount = relatedPlan.price;
    } else if (type === 'verification' && relatedId) {
      relatedPlan = await VerificationPlan.findById(relatedId);
      if (!relatedPlan) {
        return res.status(404).json({ error: 'خطة التوثيق غير موجودة' });
      }
      finalAmount = relatedPlan.price;
    }

    // Create payment record
    const payment = new Payment({
      user: req.user._id,
      type,
      amount: finalAmount,
      paymentMethod: paymentMethodId,
      paymentGateway: gateway,
      relatedAd: type === 'promotion' ? relatedId : null,
      relatedPlan: relatedPlan?._id || null
    });

    // Process payment based on gateway
    if (gateway === 'stripe' && paymentMethod.code === 'stripe') {
      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: [{
            price_data: {
              currency: 'usd',
              product_data: {
                name: type === 'promotion' ? 'ترويج إعلان' : 'توثيق مستخدم'
              },
              unit_amount: Math.round(finalAmount * 100)
            },
            quantity: 1
          }],
          mode: 'payment',
          success_url: `${req.headers.origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${req.headers.origin}/payment-cancel`
        });

        payment.gatewayTransactionId = session.id;
        await payment.save();

        return res.json({
          paymentId: payment._id,
          gateway: 'stripe',
          sessionId: session.id,
          url: session.url
        });
      } catch (error) {
        console.error('Stripe error:', error);
        return res.status(500).json({ error: 'خطأ في معالجة الدفع' });
      }
    } else if (gateway === 'paypal' && paymentMethod.code === 'paypal') {
      try {
        const create_payment_json = {
          intent: 'sale',
          payer: { payment_method: 'paypal' },
          redirect_urls: {
            return_url: `${req.headers.origin}/payment-success`,
            cancel_url: `${req.headers.origin}/payment-cancel`
          },
          transactions: [{
            amount: { total: finalAmount.toString(), currency: 'USD' },
            description: type === 'promotion' ? 'ترويج إعلان' : 'توثيق مستخدم'
          }]
        };

        paypal.payment.create(create_payment_json, async (error, payment_data) => {
          if (error) {
            return res.status(500).json({ error: 'خطأ في معالجة الدفع' });
          }

          payment.gatewayTransactionId = payment_data.id;
          await payment.save();

          const approvalUrl = payment_data.links.find(link => link.rel === 'approval_url');

          return res.json({
            paymentId: payment._id,
            gateway: 'paypal',
            paymentId: payment_data.id,
            url: approvalUrl.href
          });
        });
      } catch (error) {
        return res.status(500).json({ error: 'خطأ في معالجة الدفع' });
      }
    } else {
      // Manual payment (wallet or other)
      if (gateway === 'wallet') {
        const user = await User.findById(req.user._id);
        if (user.wallet.balance < finalAmount) {
          return res.status(400).json({ error: 'رصيد المحفظة غير كافي' });
        }
        user.wallet.balance -= finalAmount;
        await user.save();
      }

      payment.status = 'completed';
      await payment.save();

      // Process the payment result
      await processPaymentResult(payment, type, relatedId, req.user._id);

      return res.json({
        paymentId: payment._id,
        status: 'completed',
        message: 'تم الدفع بنجاح'
      });
    }
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'خطأ في إنشاء الدفع' });
  }
});

// Process payment result
async function processPaymentResult(payment, type, relatedId, userId) {
  if (type === 'promotion' && relatedId) {
    const ad = await Ad.findById(relatedId);
    if (ad) {
      ad.isPromoted = true;
      const plan = await PromotionPlan.findById(payment.relatedPlan);
      if (plan) {
        ad.promotionPlan = plan._id;
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + plan.days);
        ad.promotionExpiry = expiryDate;
      }
      await ad.save();
    }
  } else if (type === 'verification' && relatedId) {
    const user = await User.findById(userId);
    if (user) {
      user.isVerified = true;
      const plan = await VerificationPlan.findById(payment.relatedPlan);
      if (plan) {
        user.verificationPlan = plan._id;
        const expiryDate = new Date();
        if (plan.period === 'month') {
          expiryDate.setMonth(expiryDate.getMonth() + 1);
        } else if (plan.period === '3months') {
          expiryDate.setMonth(expiryDate.getMonth() + 3);
        } else if (plan.period === '6months') {
          expiryDate.setMonth(expiryDate.getMonth() + 6);
        } else if (plan.period === 'year') {
          expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        }
        user.verificationExpiry = expiryDate;
      }
      await user.save();
    }
  }
}

// Verify payment (webhook)
router.post('/verify/:paymentId', authenticate, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);

    if (!payment || payment.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ error: 'الدفع غير موجود' });
    }

    if (payment.paymentGateway === 'stripe') {
      const session = await stripe.checkout.sessions.retrieve(payment.gatewayTransactionId);
      
      if (session.payment_status === 'paid') {
        payment.status = 'completed';
        await payment.save();
        await processPaymentResult(payment, payment.type, payment.relatedAd || payment.relatedPlan, req.user._id);
        return res.json({ status: 'completed', message: 'تم التحقق من الدفع' });
      }
    }

    res.json({ status: payment.status });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في التحقق من الدفع' });
  }
});

// Get payment methods
router.get('/methods', async (req, res) => {
  try {
    const methods = await PaymentMethod.find({ isEnabled: true });
    res.json({ methods });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب طرق الدفع' });
  }
});

// Get user payments
router.get('/history', authenticate, async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('paymentMethod relatedAd relatedPlan')
      .sort('-createdAt');
    
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب سجل الدفع' });
  }
});

module.exports = router;

