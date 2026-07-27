// Implements the provider interface (see services/paymentService.js) using
// PhonePe's official Node SDK (@phonepe-pg/pg-sdk-node).
//
// NOTE ON SDK STABILITY: PhonePe's own docs have shown inconsistent builder
// method names across versions. Before going live, run:
//   node -e "console.log(Object.keys(require('@phonepe-pg/pg-sdk-node')))"
// and confirm StandardCheckoutClient / StandardCheckoutPayRequest still
// expose .builder()/.build(), .pay(), .getOrderStatus(), .validateCallback()
// as used below — adjust here (only here) if a version bump renames them.

const { StandardCheckoutPayRequest } = require("@phonepe-pg/pg-sdk-node");
const phonePeClient = require("../../config/phonepe");

async function initiatePayment({ order, returnUrl }) {
  const amountInPaise = Math.round(order.total * 100);

  const payRequest = StandardCheckoutPayRequest.builder()
    .merchantOrderId(order.order_number)
    .amount(amountInPaise)
    .redirectUrl(returnUrl)
    .build();

  const response = await phonePeClient.pay(payRequest);
  return { redirectUrl: response.redirectUrl, providerRef: order.order_number };
}

async function checkStatus(orderNumber) {
  const status = await phonePeClient.getOrderStatus(orderNumber);
  // Normalize to our own vocabulary so routes/paymentService never leak
  // provider-specific status strings to the rest of the app.
  const paid = status.state === "COMPLETED";
  const failed = status.state === "FAILED";
  return { paid, failed, raw: status.state };
}

// authHeader/rawBody come straight from the incoming webhook request.
function verifyWebhook(authHeader, rawBody) {
  const callback = phonePeClient.validateCallback(
    process.env.PHONEPE_WEBHOOK_USERNAME,
    process.env.PHONEPE_WEBHOOK_PASSWORD,
    authHeader,
    rawBody
  );
  const merchantOrderId = callback.payload?.merchantOrderId || callback.payload?.orderId;
  const paid = callback.payload?.state === "COMPLETED";
  const failed = callback.payload?.state === "FAILED";
  return { orderNumber: merchantOrderId, paid, failed };
}

module.exports = { initiatePayment, checkStatus, verifyWebhook };
