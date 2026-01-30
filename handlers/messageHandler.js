const lark = require('@larksuiteoapi/node-sdk');
const fs = require('fs');
const path = require('path');

// Simple cache for uploaded keys
const uploadCache = {
    image: null,
    file: null
};

/**
 * Handles incoming messages from Feishu
 * @param {Object} data - The message event data
 * @param {lark.Client} client - Lark SDK Client instance
 */
async function handleMessage(data, client) {
    const { message } = data;
    const { chat_id, message_type, content } = message;

    // We only handle text messages for keyword triggers
    if (message_type !== 'text') {
        return;
    }

    const textContent = JSON.parse(content).text.trim();
    console.log(`Received message: ${textContent} from chat_id: ${chat_id}`);

    // logic for different keywords
    if (textContent === '图片') {
        await replyImage(chat_id, client);
    } else if (textContent === '文件') {
        await replyFile(chat_id, client);
    } else if (textContent === 'MD') {
        await replyMarkdown(chat_id, client);
    } else if (textContent.startsWith('重复')) {
        const repeatContent = textContent.replace('重复', '').trim();
        await replyText(chat_id, repeatContent || '你要我重复什么？', client);
    } else if (textContent === '卡片') {
        await replyCard(chat_id, client);
    } else if (textContent === '帮助') {
        await replyHelp(chat_id, client);
    } else {
        await replyText(chat_id, '收到', client);
    }
}

async function replyText(chatId, text, client) {
    try {
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'text',
                content: JSON.stringify({ text }),
            },
        });
    } catch (err) {
        console.error('Failed to send text message:', err.response ? err.response.data : err);
    }
}

async function replyMarkdown(chatId, client) {
    const cardContent = {
        config: { wide_screen_mode: true },
        header: {
            title: { tag: "plain_text", content: "Markdown 消息预览" },
            template: "turquoise"
        },
        elements: [
            {
                tag: "div",
                text: {
                    tag: "lark_md",
                    content: "⭐ **Markdown 消息示例**\n\n- **加粗文本**\n- *斜体文本*\n- [飞书开放平台](https://open.feishu.cn/)\n\n--- \n*注：飞书卡片 MD 语法不支持 # 标题和引用符号，推荐使用加粗强调。*"
                }
            }
        ]
    };
    try {
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'interactive',
                content: JSON.stringify(cardContent),
            },
        });
    } catch (err) {
        console.error('Failed to send MD card:', err.response ? err.response.data : err);
    }
}

async function replyCard(chatId, client) {
    const cardContent = {
        config: { wide_screen_mode: true },
        header: {
            title: { tag: "plain_text", content: "交互式卡片示例" },
            template: "blue"
        },
        elements: [
            {
                tag: "div",
                text: { tag: "lark_md", content: "这是一个动态生成的飞书卡片消息。" }
            },
            {
                tag: "action",
                actions: [
                    {
                        tag: "button",
                        text: { tag: "plain_text", content: "点击查看文档" },
                        type: "primary",
                        url: "https://open.feishu.cn/document/ukTMukTMukTM/uYTNwUjL2UDM14yN1ATN/message-card-center/introduction"
                    }
                ]
            }
        ]
    };
    try {
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'interactive',
                content: JSON.stringify(cardContent),
            },
        });
    } catch (err) {
        console.error('Failed to send card message:', err.response ? err.response.data : err);
    }
}

async function replyImage(chatId, client) {
    try {
        const filePath = path.resolve(__dirname, '../assets/sample.png');
        if (!fs.existsSync(filePath)) {
            console.error(`Resource file missing: ${filePath}`);
            throw new Error(`Resource file missing at ${filePath}`);
        }

        // 1. Upload the image to Feishu
        const imageRes = await client.im.image.create({
            data: {
                image_type: 'message',
                image: fs.createReadStream(filePath),
            },
        });

        // The SDK returns the data directly if successful
        const imageKey = imageRes.image_key;
        if (!imageKey) {
            throw new Error(`Image upload failed: No image_key returned`);
        }

        // 2. Send the message using the image_key
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'image',
                content: JSON.stringify({ image_key: imageKey }),
            },
        });
    } catch (err) {
        console.error('Failed to upload/send image:', err.response ? err.response.data : (err.message || err));
        await replyText(chatId, '图片发送失败，请检查机器人权限或资源文件。', client);
    }
}

async function replyFile(chatId, client) {
    try {
        const filePath = path.resolve(__dirname, '../assets/sample.pdf');
        if (!fs.existsSync(filePath)) {
            console.error(`Resource file missing: ${filePath}`);
            throw new Error(`Resource file missing at ${filePath}`);
        }

        // 1. Upload the file to Feishu
        const fileRes = await client.im.file.create({
            data: {
                file_type: 'pdf',
                file_name: '示例文件.pdf',
                file: fs.createReadStream(filePath),
            },
        });

        // The SDK returns the data directly if successful
        const fileKey = fileRes.file_key;
        if (!fileKey) {
            throw new Error(`File upload failed: No file_key returned`);
        }

        // 2. Send the message using the file_key
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'file',
                content: JSON.stringify({ file_key: fileKey }),
            },
        });
    } catch (err) {
        console.error('Failed to upload/send file:', err.response ? err.response.data : (err.message || err));
        await replyText(chatId, '文件发送失败，请检查机器人权限或资源文件。', client);
    }
}

async function replyHelp(chatId, client) {
    const cardContent = {
        config: { wide_screen_mode: true },
        header: {
            title: { tag: "plain_text", content: "🔹 飞书机器人帮助手册 🔹" },
            template: "blue"
        },
        elements: [
            {
                tag: "div",
                text: {
                    tag: "lark_md",
                    content: "发送以下指令与我互动：\n\n- **图片**：获取示例图片\n- **文件**：获取示例文件\n- **MD**：发送 Markdown 格式消息\n- **重复[内容]**：让我复读你的话\n- **卡片**：获取交互式卡片\n- **帮助**：查看此菜单\n\n*其他任何内容：我会回复“收到”*"
                }
            }
        ]
    };
    try {
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'interactive',
                content: JSON.stringify(cardContent),
            },
        });
    } catch (err) {
        console.error('Failed to send help card:', err.response ? err.response.data : err);
    }
}

module.exports = { handleMessage };
