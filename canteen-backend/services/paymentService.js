// Provider-agnostic payment service. Every route in routes/payments.js
// talks to THIS module, never to a gateway SDK directly — so switching
// payment gateways later means writing one new file under
// services/providers/ and changing PAYMENT_PROVIDER in .env, with no
// changes anywhere else in the app.
//
// Provider contract (all async):
//   initiatePayment({ order, returnUrl }) -> { redirectUrl, providerRef }
//   checkStatus(orderNumber)              -> { paid, failed, raw }
//   verifyWebhook(authHeader, rawBody)     -> { orderNumber, paid, failed }

const PROVIDERS = {
  phonepe: () => require("./providers/phonepeProvider"),
};

const providerName = process.env.PAYMENT_PROVIDER || "phonepe";
const loadProvider = PROVIDERS[providerName];

if (!loadProvider) {
  throw new Error(
    `Unknown PAYMENT_PROVIDER "${providerName}". Available: ${Object.keys(PROVIDERS).join(", ")}`
  );
}

module.exports = loadProvider();
