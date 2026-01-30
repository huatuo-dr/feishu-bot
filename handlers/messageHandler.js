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
    const mdContent = {
        text: "## Markdown 消息示例\n\n- **加粗文本**\n- *斜体文本*\n- [飞书开放平台](https://open.feishu.cn/)\n\n> 这是一段引用内容。"
    };
    try {
        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'post',
                content: JSON.stringify({
                    zh_cn: {
                        title: "Markdown 回复",
                        content: [
                            [{ tag: "text", text: mdContent.text }]
                        ]
                    }
                }),
            },
        });
    } catch (err) {
        console.error('Failed to send MD message:', err.response ? err.response.data : err);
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
        if (!uploadCache.image) {
            const imagePath = path.join(__dirname, '../assets/sample.png');
            const res = await client.im.image.create({
                data: {
                    image_type: 'message',
                    image: fs.createReadStream(imagePath),
                },
            });
            uploadCache.image = res.data.image_key;
        }

        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'image',
                content: JSON.stringify({ image_key: uploadCache.image }),
            },
        });
    } catch (err) {
        console.error('Failed to upload/send image:', err.response ? err.response.data : err);
        await replyText(chatId, '图片发送失败，请检查资源文件是否存在。', client);
    }
}

async function replyFile(chatId, client) {
    try {
        if (!uploadCache.file) {
            const filePath = path.join(__dirname, '../assets/sample.pdf');
            const res = await client.im.file.create({
                data: {
                    file_type: 'stream',
                    file_name: 'sample.pdf',
                    file: fs.createReadStream(filePath),
                },
            });
            uploadCache.file = res.data.file_key;
        }

        await client.im.message.create({
            params: { receive_id_type: 'chat_id' },
            data: {
                receive_id: chatId,
                msg_type: 'file',
                content: JSON.stringify({ file_key: uploadCache.file }),
            },
        });
    } catch (err) {
        console.error('Failed to upload/send file:', err.response ? err.response.data : err);
        await replyText(chatId, '文件发送失败，请检查资源文件是否存在。', client);
    }
}

async function replyHelp(chatId, client) {
    const helpText = `🔹 **飞书机器人帮助手册** 🔹\n\n发送以下指令与我互动：\n- **图片**：获取示例图片\n- **文件**：获取示例文件\n- **MD**：发送 Markdown 格式消息\n- **重复[内容]**：让我复读你的话\n- **卡片**：获取交互式卡片\n- **其他任何内容**：我会回复“收到”`;
    await replyText(chatId, helpText, client);
}

module.exports = { handleMessage };
