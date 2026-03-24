import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import logger from './utils/logger.js';

dotenv.config({ override: true });
connectDB();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
    logger.info(`INCOMING REQUEST: ${req.method} ${req.originalUrl}`);
    next();
});
app.use('/api/whatsapp', whatsappRoutes);
app.all('/', (req, res) => {
    logger.info(`ROOT REACHED: ${req.method} ${req.originalUrl}`);
    res.status(200).send('Server is running, but you hit the root. Use /api/whatsapp/webhook for Twilio.');
});
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'UP' });
});
app.use((err, req, res, next) => {
    logger.error(err.stack);
    res.status(500).send('Something broke!');
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
});

export default app;
