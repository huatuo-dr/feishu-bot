require('dotenv').config();
const lark = require('@larksuiteoapi/node-sdk');
const fs = require('fs');
const path = require('path');

const client = new lark.Client({
    appId: process.env.LARK_APP_ID,
    appSecret: process.env.LARK_APP_SECRET,
});

async function test() {
    const chatId = 'oc_1cedc78c5e0c97cb3aff6f5afe54c24e';

    // Test Image
    try {
        console.log('--- Testing Image Upload ---');
        const imagePath = path.resolve(__dirname, '../assets/sample.png');
        console.log('Local path:', imagePath);

        const imageRes = await client.im.image.create({
            data: {
                image_type: 'message',
                image: fs.createReadStream(imagePath),
            },
        });
        console.log('Upload Result:', JSON.stringify(imageRes, null, 2));

        if (imageRes.code === 0) {
            console.log('Sending Image Message...');
            const msgRes = await client.im.message.create({
                params: { receive_id_type: 'chat_id' },
                data: {
                    receive_id: chatId,
                    msg_type: 'image',
                    content: JSON.stringify({ image_key: imageRes.data.image_key }),
                },
            });
            console.log('Message Result:', JSON.stringify(msgRes, null, 2));
        }
    } catch (err) {
        console.error('Image Error:', err.response ? err.response.data : err);
    }

    // Test File
    try {
        console.log('\n--- Testing File Upload ---');
        const filePath = path.resolve(__dirname, '../assets/sample.pdf');

        const fileRes = await client.im.file.create({
            data: {
                file_type: 'pdf',
                file_name: 'test.pdf',
                file: fs.createReadStream(filePath),
            },
        });
        console.log('Upload Result:', JSON.stringify(fileRes, null, 2));

        if (fileRes.code === 0) {
            console.log('Sending File Message...');
            const msgRes = await client.im.message.create({
                params: { receive_id_type: 'chat_id' },
                data: {
                    receive_id: chatId,
                    msg_type: 'file',
                    content: JSON.stringify({ file_key: fileRes.data.file_key }),
                },
            });
            console.log('Message Result:', JSON.stringify(msgRes, null, 2));
        }
    } catch (err) {
        console.error('File Error:', err.response ? err.response.data : err);
    }
}

test();
