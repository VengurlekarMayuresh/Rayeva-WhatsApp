import OpenAI from 'openai';
import dotenv from 'dotenv';
import { getIntentPrompt } from '../prompts/intentPrompt.js';
import logger from '../utils/logger.js';

dotenv.config({ override: true });

const KNOWN_INTENTS = new Set([
    'ORDER_STATUS',
    'RETURN_POLICY',
    'CANCEL_ORDER',
    'RETURN_ORDER',
    'REFUND_REQUEST',
    'GENERAL_QUERY',
]);

const extractOrderIdFromText = (text) => {
    if (!text || typeof text !== 'string') return null;

    const match = text.match(/\b(ORD[\s-]*\d+)\b/i);
    return match ? match[1].replace(/[\s-]/g, '').toUpperCase() : null;
};

const detectRuleBasedIntent = (message) => {
    if (!message || typeof message !== 'string') return null;

    const lower = message.toLowerCase();
    const hasCancelVerb = /\b(cancel|cancellation|cancelled|canceling|cancelling|call\s+off|stop)\b/.test(lower);
    const hasOrderContext = /\b(order|purchase|shipment|parcel)\b/.test(lower);

    if (hasCancelVerb && hasOrderContext) {
        return 'CANCEL_ORDER';
    }

    return null;
};

const normalizeIntent = (intent) => {
    if (!intent || typeof intent !== 'string') return 'GENERAL_QUERY';

    const normalized = intent.trim().toUpperCase();
    return KNOWN_INTENTS.has(normalized) ? normalized : 'GENERAL_QUERY';
};

const openai = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY,
    defaultHeaders: {
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'WhatsApp Support Bot',
    },
});

export const classifyIntent = async (message) => {
    try {
        const ruleBasedIntent = detectRuleBasedIntent(message);
        const extractedOrderId = extractOrderIdFromText(message);

        if (ruleBasedIntent) {
            logger.info(`Rule-based Intent Classification: ${ruleBasedIntent}`);
            return {
                intent: ruleBasedIntent,
                reasoning: 'Rule-based explicit cancel detection',
                orderId: extractedOrderId,
            };
        }

        const prompt = getIntentPrompt(message);

        const response = await openai.chat.completions.create({
            model: 'stepfun/step-3.5-flash:free', // Default high-performance model on OpenRouter
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
            temperature: 0,
        });

        const result = JSON.parse(response.choices[0].message.content);
        const normalizedIntent = normalizeIntent(result.intent);
        const fallbackIntent = detectRuleBasedIntent(message);

        const finalResult = {
            intent: fallbackIntent || normalizedIntent,
            reasoning: result.reasoning || 'Classified by AI',
            orderId: extractOrderIdFromText(result.orderId) || extractedOrderId,
        };

        logger.info(`AI Intent Classification: ${finalResult.intent}`);
        return finalResult;
    } catch (error) {
        logger.error(`AI Intent Classification Error: ${error.message}`);
        const fallbackIntent = detectRuleBasedIntent(message);
        return {
            intent: fallbackIntent || 'GENERAL_QUERY',
            reasoning: fallbackIntent ? 'Rule-based fallback after AI failure' : 'AI Service Failure',
            orderId: extractOrderIdFromText(message),
        };
    }
};
