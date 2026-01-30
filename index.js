require('dotenv').config();
const lark = require('@larksuiteoapi/node-sdk');
const { handleMessage } = require('./handlers/messageHandler');

// Initialize Lark Client
const client = new lark.Client({
    appId: process.env.LARK_APP_ID,
    appSecret: process.env.LARK_APP_SECRET,
});

// Initialize Event Dispatcher
const eventDispatcher = new lark.EventDispatcher({
    // Long Connection doesn't strictly need verificationToken/encryptKey for security 
    // as the connection is already authenticated via App ID/Secret
    verificationToken: process.env.LARK_VERIFICATION_TOKEN,
    encryptKey: process.env.LARK_ENCRYPT_KEY,
}).register({
    'im.message.receive_v1': async (data) => {
        await handleMessage(data, client);
        return { code: 0 };
    },
});

// Initialize WS Client for Long Connection
const wsClient = new lark.WSClient({
    appId: process.env.LARK_APP_ID,
    appSecret: process.env.LARK_APP_SECRET,
    eventDispatcher: eventDispatcher,
});

// Start the WS Client with the dispatcher wrapped in an object
wsClient.start({ eventDispatcher })
    .then(() => {
        console.log('✅ Feishu Bot started in Long Connection mode.');
        console.log('🚀 Listening for events...');
    })
    .catch((err) => {
        console.error('❌ Failed to start Feishu Bot in Long Connection mode:', err);
    });

// Handle termination
process.on('SIGINT', () => {
    console.log('\nStopping bot...');
    process.exit();
});
