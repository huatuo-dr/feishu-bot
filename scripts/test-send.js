require('dotenv').config();
const lark = require('@larksuiteoapi/node-sdk');

const client = new lark.Client({
    appId: process.env.LARK_APP_ID,
    appSecret: process.env.LARK_APP_SECRET,
});

async function test() {
    try {
        console.log('Attempting to send a test message...');
        // Using a hardcoded chat_id from the logs for testing
        const res = await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: 'oc_1cedc78c5e0c97cb3aff6f5afe54c24e',
                msg_type: 'text',
                content: JSON.stringify({ text: '这是一条系统自检测试消息' }),
            },
        });
        console.log('Success:', res);
    } catch (err) {
        console.error('Failure:', err.response ? err.response.data : err);
    }
}

test();
