export const getIntentPrompt = (message) => {
  return `
You are a helpful AI customer support assistant for a WhatsApp bot.
Classify the following customer message into EXACTLY one of these intents:

1. ORDER_STATUS: Customer is asking about their order's progress, location, or delivery date.
2. RETURN_POLICY: Customer is asking about general return rules.
3. CANCEL_ORDER: Customer explicitly wants to cancel an order they placed.
4. RETURN_ORDER: Customer wants to return an item they have already received.
5. REFUND_REQUEST: Customer is explicitly asking for a refund or has a major complaint.
6. GENERAL_QUERY: Chatting or queries not covered above.

If the customer mentions an order ID (usually starting with ORD followed by numbers), extract it.

Respond ONLY with a JSON object in the following format:
{
  "intent": "THE_COMMAND",
  "reasoning": "Brief explanation",
  "orderId": "Extracted order ID (e.g. ORD1021) or null if not found"
}

Customer message: "${message}"
  `.trim();
};
