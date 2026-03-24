# AI WhatsApp Support Bot

A production-style AI-powered WhatsApp bot that assists customers with order-related queries and escalates issues when needed.

## Features

- **Order Status Queries**: Automatically provides real-time status of orders using MongoDB.
- **AI Intent Classification**: Uses GPT-3.5/GPT-4 via OpenAI to understand customer messages.
- **Return Policy Assistance**: Provides predefined policy information.
- **Refund Escalation**: Automatically flags and escalates refund requests.
- **Conversation Logging**: All interactions are logged for auditing and analysis.
- **Production Ready**: Includes Winston logging, Zod validation, and clean architecture.

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: MongoDB + Mongoose
- **AI**: OpenAI API
- **WhatsApp**: Twilio WhatsApp API
- **Validation**: Zod
- **Logging**: Winston

## Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB (Running locally or on Atlas)
- OpenAI API Key
- Twilio Account (Account SID, Auth Token, and WhatsApp Sandbox Number)

### Setup

1. **Clone the project** and navigate to the directory.
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and fill in your keys.
   ```bash
   cp .env.example .env
   ```
4. **Seed the Database**:
   Populate test order data.
   ```bash
   node seed.js
   ```
5. **Start the Server**:
   ```bash
   npm start
   ```
   For development:
   ```bash
   npm run dev
   ```

## API Endpoints

- `POST /api/whatsapp/webhook`: Twilio webhook endpoint.
- `GET /health`: Server health check.

## Architecture

1. **Twilio Webhook** receives a message.
2. **Express API** validates the payload with Zod.
3. **AI Service** classifies the intent (ORDER_STATUS, RETURN_POLICY, etc.).
4. **Business Logic** processes the intent (Query DB or provide policy).
5. **Twilio Service** sends the response back to the user.
6. **Mongoose** logs the conversation for auditing.
