import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
    orderId: {
        type: String,
        required: true,
        unique: true,
    },
    customerPhone: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        required: true,
        enum: ['PENDING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'],
        default: 'PENDING',
    },
    estimatedDelivery: {
        type: Date,
        required: true,
    },
}, {
    timestamps: true,
});

const Order = mongoose.model('Order', orderSchema);

export default Order;
