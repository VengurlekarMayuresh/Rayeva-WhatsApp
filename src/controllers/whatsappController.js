import { z } from 'zod';
import { classifyIntent } from '../services/aiIntentService.js';
import { sendWhatsAppMessage } from '../services/whatsappService.js';
import Order from '../models/orderModel.js';
import ConversationLog from '../models/conversationModel.js';
import logger from '../utils/logger.js';
import { RETURN_POLICY } from '../constants/returnPolicy.js';
const whatsappMessageSchema = z.object({
    From: z.string(),
    Body: z.string(),
});

export const handleWebhook = async (req, res) => {
    try {
        logger.info(`Incoming Webhook Data: ${JSON.stringify(req.body)}`);
        if (!req.body || Object.keys(req.body).length === 0) {
            logger.warn('Empty Request Body');
            return res.status(400).send('Empty Request Body');
        }
        const From = req.body.From;
        const Body = req.body.Body;

        if (!From || !Body) {
            logger.warn(`Missing From or Body. From: ${From}, Body: ${Body}`);
            return res.status(400).send('Missing From or Body');
        }

        logger.info(`Processing Message: "${Body}" from ${From}`);
        const { intent, orderId } = await classifyIntent(Body);

        let responseMessage = '';
        switch (intent) {
            case 'ORDER_STATUS':
                if (!orderId) {
                    responseMessage = "Could you please provide your Order ID? I'll be happy to check the status for you.";
                } else {
                    const order = await Order.findOne({ orderId: orderId.trim() });
                    if (order) {
                        if (order.customerPhone === From) {
                            responseMessage = `📦 Order ${orderId}:\nStatus: *${order.status}*\nEstimated delivery: *${order.estimatedDelivery.toDateString()}*.\n\nIs there anything else I can help with?`;
                        } else {
                            responseMessage = `⚠️ This order (${orderId}) does not belong to your phone number. For security reasons, I can only provide details to the original customer. If you think this is a mistake, please provide more details or contact support.`;
                        }
                    } else {
                        responseMessage = `❌ Sorry, I couldn't find an order with ID *${orderId}*. Please check the ID and try again.`;
                    }
                }
                break;

            case 'CANCEL_ORDER':
                if (!orderId) {
                    responseMessage = "Please provide the Order ID you'd like to cancel.";
                } else {
                    const order = await Order.findOne({ orderId: orderId.trim() });
                    if (!order) {
                        responseMessage = `❌ I couldn't find order *${orderId}*. Please check the ID.`;
                    } else if (order.customerPhone !== From) {
                        responseMessage = `⚠️ For security, I can only cancel orders belonging to your phone number.`;
                    } else if (['CANCELLED', 'RETURNED'].includes(order.status)) {
                        responseMessage = `Order *${orderId}* is already *${order.status}*.`;
                    } else if (order.status === 'DELIVERED') {
                        responseMessage = `📦 Order *${orderId}* has already been delivered and cannot be canceled. You may initiate a return instead.`;
                    } else {
                        order.status = 'CANCELLED';
                        await order.save();
                        responseMessage = `✅ Order *${orderId}* has been successfully canceled. A refund (if applicable) will be processed in 5-7 business days.`;
                        logger.info(`Order ${orderId} canceled by ${From}`);
                    }
                }
                break;

            case 'RETURN_ORDER':
                if (!orderId) {
                    responseMessage = "Please provide the Order ID you'd like to return.";
                } else {
                    const order = await Order.findOne({ orderId: orderId.trim() });
                    if (!order) {
                        responseMessage = `❌ I couldn't find order *${orderId}*. Please check the ID.`;
                    } else if (order.customerPhone !== From) {
                        responseMessage = `⚠️ For security, I can only initiate returns for orders belonging to your phone number.`;
                    } else if (order.status !== 'DELIVERED') {
                        responseMessage = `📦 Return can only be initiated for *DELIVERED* orders. Current status: *${order.status}*.`;
                    } else if (order.status === 'RETURNED') {
                        responseMessage = `Order *${orderId}* has already been marked as returned.`;
                    } else {
                        order.status = 'RETURNED';
                        await order.save();
                        responseMessage = `🔄 Return request for Order *${orderId}* has been initiated. Please keep the original packaging ready for pickup.`;
                        logger.info(`Order ${orderId} return initiated by ${From}`);
                    }
                }
                break;

            case 'RETURN_POLICY':
                responseMessage = RETURN_POLICY;
                break;

            case 'REFUND_REQUEST':
                responseMessage = "I've escalated your refund request to our senior support team. Someone will contact you shortly.";
                logger.info(`Escalated Refund Request from ${From}`);
                break;

            case 'GENERAL_QUERY':
            default:
                responseMessage = "I'm your AI assistant. I can help with order status, returns, and refunds. How can I help you today?";
                break;
        }
        await sendWhatsAppMessage(From, responseMessage);
        
        await ConversationLog.create({
            phone: From,
            message: Body,
            intent,
            response: responseMessage,
        });

        res.status(200).send('Event Handled');
    } catch (error) {
        logger.error(`Webhook Handling Error: ${error.message}`);
        res.status(500).send(`Internal Server Error: ${error.message}`);
    }
};
