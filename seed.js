import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from './src/models/orderModel.js';
import fs from 'fs/promises';
import path from 'path';

dotenv.config();

const seedDB = async () => {
    try {
        const orderDataPath = path.resolve('order.json');
        const orderDataJSON = await fs.readFile(orderDataPath, 'utf-8');
        const orderData = JSON.parse(orderDataJSON);
        const seedOrders = orderData.map(order => ({
            ...order,
            customerPhone: order.customerPhone.startsWith('whatsapp:') ? order.customerPhone : `whatsapp:${order.customerPhone}`
        }));

        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB for seeding...');

        await Order.deleteMany({});
        console.log('Cleared existing orders.');

        await Order.insertMany(seedOrders);
        console.log('Seeded initial orders.');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDB();
