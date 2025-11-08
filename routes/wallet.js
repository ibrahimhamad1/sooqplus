const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Payment = require('../models/Payment');
const PaymentMethod = require('../models/PaymentMethod');
const { authenticate } = require('../middleware/auth');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('paypal-rest-sdk');

// Configure PayPal
paypal.configure({
  mode: process.env.PAYPAL_MODE || 'sandbox',
  client_id: process.env.PAYPAL_CLIENT_ID || '',
  client_secret: process.env.PAYPAL_CLIENT_SECRET || ''
});

// Get wallet balance
router.get('/balance', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    res.json({
      balance: user.wallet?.balance || 0,
      currency: user.wallet?.currency || 'IQD'
    });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب رصيد المحفظة' });
  }
});

// Get available payment methods for top-up
router.get('/payment-methods', authenticate, async (req, res) => {
  try {
    const methods = await PaymentMethod.find({ 
      isEnabled: true,
      code: { $in: ['stripe', 'paypal', 'manual'] } // Only online payment methods
    }).sort('order');

    res.json({ methods });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب طرق الدفع' });
  }
});

// Create wallet top-up payment
router.post('/topup', authenticate, async (req, res) => {
  try {
    const { amount, paymentMethodId, gateway = 'manual' } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'المبلغ غير صحيح' });
    }

    const paymentMethod = await PaymentMethod.findById(paymentMethodId);
    if (!paymentMethod || !paymentMethod.isEnabled) {
      return res.status(400).json({ error: 'طريقة الدفع غير متاحة' });
    }

    // Create payment record
    const payment = new Payment({
      user: req.user._id,
      type: 'wallet_topup',
      amount: amount,
      paymentMethod: paymentMethodId,
      paymentGateway: gateway,
      status: 'pending'
    });

    await payment.save();

    // Process payment based on gateway
    if (gateway === 'stripe' && paymentMethod.code === 'stripe') {
      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: [{
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'شحن رصيد المحفظة'
              },
              unit_amount: Math.round(amount * 100)
            },
            quantity: 1
          }],
          mode: 'payment',
          success_url: `${req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet-topup-success?payment_id=${payment._id}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet-topup-cancel`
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
            return_url: `${req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet-topup-success?payment_id=${payment._id}`,
            cancel_url: `${req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet-topup-cancel`
          },
          transactions: [{
            item_list: {
              items: [{
                name: 'شحن رصيد المحفظة',
                sku: 'wallet-topup',
                price: amount.toString(),
                currency: 'USD',
                quantity: 1
              }]
            },
            amount: {
              currency: 'USD',
              total: amount.toString()
            },
            description: 'شحن رصيد المحفظة'
          }]
        };

        paypal.payment.create(create_payment_json, async (error, paypalPayment) => {
          if (error) {
            console.error('PayPal error:', error);
            return res.status(500).json({ error: 'خطأ في معالجة الدفع' });
          }

          const approvalUrl = paypalPayment.links.find(link => link.rel === 'approval_url');
          if (approvalUrl) {
            payment.gatewayTransactionId = paypalPayment.id;
            await payment.save();

            return res.json({
              paymentId: payment._id,
              gateway: 'paypal',
              paymentId: paypalPayment.id,
              url: approvalUrl.href
            });
          }
        });
      } catch (error) {
        console.error('PayPal error:', error);
        return res.status(500).json({ error: 'خطأ في معالجة الدفع' });
      }
    } else {
      // Manual payment - mark as completed and add to wallet
      payment.status = 'completed';
      await payment.save();

      // Add to wallet
      const user = await User.findById(req.user._id);
      if (user) {
        user.wallet = user.wallet || {};
        user.wallet.balance = (user.wallet.balance || 0) + amount;
        await user.save();
      }

      return res.json({
        paymentId: payment._id,
        gateway: 'manual',
        status: 'completed',
        message: 'تم شحن الرصيد بنجاح'
      });
    }
  } catch (error) {
    console.error('Top-up error:', error);
    res.status(500).json({ error: 'خطأ في شحن الرصيد' });
  }
});

// Handle payment success callback
router.get('/topup-success', authenticate, async (req, res) => {
  try {
    const { payment_id, session_id } = req.query;

    const payment = await Payment.findById(payment_id);
    if (!payment || payment.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ error: 'الدفعة غير موجودة' });
    }

    // Verify payment with gateway
    if (payment.paymentGateway === 'stripe' && session_id) {
      try {
        const session = await stripe.checkout.sessions.retrieve(session_id);
        if (session.payment_status === 'paid') {
          payment.status = 'completed';
          payment.gatewayTransactionId = session.payment_intent;
          await payment.save();

          // Add to wallet
          const user = await User.findById(req.user._id);
          if (user) {
            user.wallet = user.wallet || {};
            user.wallet.balance = (user.wallet.balance || 0) + payment.amount;
            await user.save();
          }

          return res.json({ 
            success: true, 
            message: 'تم شحن الرصيد بنجاح',
            balance: user.wallet.balance
          });
        }
      } catch (error) {
        console.error('Stripe verification error:', error);
      }
    } else if (payment.paymentGateway === 'paypal') {
      const { PayerID, paymentId } = req.query;
      if (PayerID && paymentId) {
        try {
          const execute_payment_json = {
            payer_id: PayerID
          };

          paypal.payment.execute(paymentId, execute_payment_json, async (error, payment_exec) => {
            if (error) {
              console.error('PayPal execution error:', error);
              return res.status(500).json({ error: 'خطأ في تنفيذ الدفع' });
            }

            if (payment_exec.state === 'approved') {
              payment.status = 'completed';
              payment.gatewayTransactionId = paymentId;
              await payment.save();

              // Add to wallet
              const user = await User.findById(req.user._id);
              if (user) {
                user.wallet = user.wallet || {};
                user.wallet.balance = (user.wallet.balance || 0) + payment.amount;
                await user.save();
              }

              return res.json({ 
                success: true, 
                message: 'تم شحن الرصيد بنجاح',
                balance: user.wallet.balance
              });
            }
          });
        } catch (error) {
          console.error('PayPal error:', error);
        }
      }
    }

    res.json({ success: false, message: 'لم يتم تأكيد الدفع بعد' });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في معالجة الدفع' });
  }
});

// Get wallet transactions
router.get('/transactions', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const transactions = await Payment.find({
      user: req.user._id,
      type: 'wallet_topup'
    })
      .populate('paymentMethod', 'name code icon')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit));

    const total = await Payment.countDocuments({
      user: req.user._id,
      type: 'wallet_topup'
    });

    res.json({
      transactions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'خطأ في جلب المعاملات' });
  }
});

module.exports = router;

