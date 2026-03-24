import twilio from 'twilio';
import dotenv from 'dotenv';
import logger from '../utils/logger.js';

dotenv.config({ override: true });

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

export const sendWhatsAppMessage = async (to, body) => {
    try {
        const message = await client.messages.create({
            from: process.env.TWILIO_PHONE_NUMBER,
            to,
            body,
        });
        logger.info(`WhatsApp Message Sent: ${message.sid} to ${to}`);
        return message;
    } catch (error) {
        logger.error(`WhatsApp Service Error: ${error.message}`);
        throw error;
    }
};
