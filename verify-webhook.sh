#!/bin/bash

# Webhook Verification Script
# This script helps verify your webhook endpoint is accessible

echo "=== Stripe Webhook Verification ==="
echo ""

# Get ngrok URL (you may need to adjust this)
NGROK_URL="${1:-https://b54b5c898a94.ngrok-free.app}"
WEBHOOK_URL="${NGROK_URL}/api/webhooks/stripe"

echo "Testing webhook endpoint: ${WEBHOOK_URL}"
echo ""

# Test 1: Check if endpoint is reachable
echo "1. Testing endpoint reachability..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${WEBHOOK_URL}" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}')

if [ "$HTTP_CODE" -ge 200 ] && [ "$HTTP_CODE" -lt 500 ]; then
  echo "✅ Endpoint is reachable (HTTP ${HTTP_CODE})"
else
  echo "❌ Endpoint returned HTTP ${HTTP_CODE}"
  echo "   Check if:"
  echo "   - ngrok is running"
  echo "   - Your application is running"
  echo "   - The URL is correct"
fi

echo ""

# Test 2: Check environment variables
echo "2. Checking environment variables..."
if [ -f .env ]; then
  if grep -q "STRIPE_WEBHOOK_SECRET" .env; then
    echo "✅ STRIPE_WEBHOOK_SECRET found in .env"
  else
    echo "❌ STRIPE_WEBHOOK_SECRET not found in .env"
    echo "   Add it from Stripe Dashboard → Webhooks → Signing secret"
  fi
  
  if grep -q "STRIPE_SECRET_KEY" .env; then
    echo "✅ STRIPE_SECRET_KEY found in .env"
  else
    echo "❌ STRIPE_SECRET_KEY not found in .env"
  fi
else
  echo "❌ .env file not found"
fi

echo ""

# Test 3: Check if ngrok is running
echo "3. Checking ngrok status..."
if pgrep -x "ngrok" > /dev/null; then
  echo "✅ ngrok is running"
  echo "   Current ngrok URL: ${NGROK_URL}"
  echo "   Make sure this matches your Stripe Dashboard webhook URL"
else
  echo "❌ ngrok is not running"
  echo "   Start it with: ngrok http 3000"
fi

echo ""

# Test 4: Instructions
echo "4. Next steps:"
echo "   a) Verify webhook URL in Stripe Dashboard:"
echo "      ${WEBHOOK_URL}"
echo ""
echo "   b) Ensure these events are selected:"
echo "      - customer.subscription.created"
echo "      - customer.subscription.updated"
echo "      - customer.subscription.deleted"
echo "      - invoice.payment_succeeded"
echo "      - invoice.payment_failed"
echo ""
echo "   c) Test webhook from Stripe Dashboard:"
echo "      Dashboard → Webhooks → Your endpoint → Send test webhook"
echo ""
echo "   d) Check application logs for webhook events"

echo ""
echo "=== Verification Complete ==="
