const net = require('net');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

async function checkPort(port) {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve(false);
            }
        });
        server.once('listening', () => {
            server.close();
            resolve(true);
        });
        server.listen(port);
    });
}

function checkEnv() {
    const requiredEnv = ['LARK_APP_ID', 'LARK_APP_SECRET', 'LARK_VERIFICATION_TOKEN'];
    const missing = requiredEnv.filter(key => !process.env[key] || process.env[key].startsWith('your_'));
    return missing;
}

async function run() {
    console.log('🔍 开始环境自检...\n');

    // 1. 检查 Node.js 版本
    const version = process.versions.node;
    const major = parseInt(version.split('.')[0]);
    if (major < 18) {
        console.warn(`⚠️  警告: 当前 Node.js 版本为 ${version}，建议使用 >= 18.0.0 以获得最佳支持。`);
    } else {
        console.log(`✅ Node.js 版本: ${version}`);
    }

    // 2. 检查环境变量
    const missing = checkEnv();
    if (missing.length > 0) {
        console.error(`❌ 缺失环境变量: ${missing.join(', ')}`);
        console.error('👉 请在 .env 文件中配置这些值。');
    } else {
        console.log('✅ 环境变量已配置。');
    }

    // 3. 内网穿透与订阅建议
    console.log('\n🌐 订阅方式说明:');
    console.log('当前项目已切换为“长连接 (WebSocket)”模式。');
    console.log('1. 请在飞书开放平台“事件与回调”页面选择“使用长连接接收事件”。');
    console.log('2. 此模式下无需公网 IP 和内网穿透（无需使用 ngrok）。');
    console.log('3. 确保你的网络环境可以访问飞书服务器域名。');

    console.log('\n🚀 如果配置已完成，可以使用 `npm start` 启动服务。');
}

run();
