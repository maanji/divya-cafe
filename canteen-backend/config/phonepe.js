// PhonePe Standard Checkout client (Node.js SDK, package @phonepe-pg/pg-sdk-node).
//
// IMPORTANT: PhonePe's SDK exports have changed across versions and their
// own docs are inconsistent about exact builder method names. Before
// relying on this in production, run:
//   node -e "console.log(Object.keys(require('@phonepe-pg/pg-sdk-node')))"
// after `npm install`, and check the builder chain shown below against
// whatever your installed version actually exports (StandardCheckoutClient,
// StandardCheckoutPayRequest, Env are the ones used here).

require("dotenv").config();
const { StandardCheckoutClient, Env } = require("@phonepe-pg/pg-sdk-node");

const clientId = process.env.PHONEPE_CLIENT_ID;
const clientSecret = process.env.PHONEPE_CLIENT_SECRET;
const clientVersion = Number(process.env.PHONEPE_CLIENT_VERSION || 1);
const env = process.env.PHONEPE_ENV === "PRODUCTION" ? Env.PRODUCTION : Env.SANDBOX;

if (!clientId || !clientSecret) {
  console.warn(
    "PHONEPE_CLIENT_ID / PHONEPE_CLIENT_SECRET are not set — PhonePe payments will fail until they are."
  );
}

// getInstance() enforces a singleton — calling it twice with different
// args throws, so only ever create the client here and import it elsewhere.
const phonePeClient = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);

module.exports = phonePeClient;
