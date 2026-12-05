const express = require("express");
const crypto = require("crypto");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/esewa/init", authenticate, (request, response) => {
  const { amount, orderId } = request.body;
  if (!process.env.ESEWA_MERCHANT_CODE || !process.env.ESEWA_SECRET) {
    return response.status(503).json({ message: "eSewa credentials are not configured" });
  }
  const transactionUuid = `PASAL-${orderId}-${Date.now()}`;
  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const signature = crypto.createHmac("sha256", process.env.ESEWA_SECRET)
    .update(`total_amount=${amount},transaction_uuid=${transactionUuid},product_code=${process.env.ESEWA_MERCHANT_CODE}`)
    .digest("base64");

  response.json({
    endpoint: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    payload: { amount, total_amount: amount, tax_amount: 0, product_service_charge: 0, product_delivery_charge: 0, transaction_uuid: transactionUuid, product_code: process.env.ESEWA_MERCHANT_CODE, signed_field_names: signedFieldNames, signature }
  });
});

router.post("/khalti/init", authenticate, (request, response) => {
  if (!process.env.KHALTI_SECRET_KEY) {
    return response.status(503).json({ message: "Khalti credentials are not configured" });
  }
  response.status(501).json({ message: "Khalti server initialization requires the live secret and return URL; provider API integration is ready to configure" });
});

module.exports = router;
