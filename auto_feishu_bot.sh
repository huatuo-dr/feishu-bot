#!/bin/bash

# Configuration
APP_NAME="feishu-bot"
MAIN_FILE="index.js"
LOG_FILE="running.log"
ENV_FILE=".env"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_env() {
    echo -e "${YELLOW}🔍 检查环境配置...${NC}"
    if [ ! -f "$ENV_FILE" ]; then
        echo -e "${RED}❌ 错误: 未找到 $ENV_FILE 文件。请从 .env.example 复制并配置。${NC}"
        exit 1
    fi

    # Check for required variables
    APP_ID=$(grep LARK_APP_ID "$ENV_FILE" | cut -d '=' -f2)
    APP_SECRET=$(grep LARK_APP_SECRET "$ENV_FILE" | cut -d '=' -f2)

    if [[ -z "$APP_ID" || "$APP_ID" == "your_app_id" ]]; then
        echo -e "${RED}❌ 错误: $ENV_FILE 中的 LARK_APP_ID 未配置。${NC}"
        exit 1
    fi

    if [[ -z "$APP_SECRET" || "$APP_SECRET" == "your_app_secret" ]]; then
        echo -e "${RED}❌ 错误: $ENV_FILE 中的 LARK_APP_SECRET 未配置。${NC}"
        exit 1
    fi

    echo -e "${GREEN}✅ 环境配置校验通过。${NC}"
}

get_pid() {
    pgrep -f "node $MAIN_FILE"
}

start() {
    PID=$(get_pid)
    if [ -n "$PID" ]; then
        echo -e "${YELLOW}⚠️  警告: $APP_NAME 已经在运行中 (PID: $PID)。${NC}"
    else
        check_env
        echo -e "${YELLOW}🚀 正在启动 $APP_NAME...${NC}"
        nohup node "$MAIN_FILE" > "$LOG_FILE" 2>&1 &
        sleep 2
        PID=$(get_pid)
        if [ -n "$PID" ]; then
            echo -e "${GREEN}✅ 启动成功! (PID: $PID)${NC}"
            echo -e "📄 日志输出已重定向至: $LOG_FILE"
        else
            echo -e "${RED}❌ 启动失败，请检查 $LOG_FILE 以获取更多信息。${NC}"
            exit 1
        fi
    fi
}

stop() {
    PID=$(get_pid)
    if [ -n "$PID" ]; then
        echo -e "${YELLOW}🛑 正在停止 $APP_NAME (PID: $PID)...${NC}"
        kill "$PID"
        sleep 1
        PID=$(get_pid)
        if [ -z "$PID" ]; then
            echo -e "${GREEN}✅ 已成功停止。${NC}"
        else
            echo -e "${RED}❌ 停止失败，尝试使用强制杀死...${NC}"
            kill -9 "$PID"
            echo -e "${GREEN}✅ 已强制停止。${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  提示: $APP_NAME 未在运行。${NC}"
    fi
}

status() {
    PID=$(get_pid)
    if [ -n "$PID" ]; then
        echo -e "${GREEN}🟢 $APP_NAME 正在运行 (PID: $PID)${NC}"
        echo -e "📈 最近的日志输出:"
        tail -n 5 "$LOG_FILE"
    else
        echo -e "${RED}🔴 $APP_NAME 未在运行。${NC}"
    fi
}

case "$1" in
    start)
        start
        ;;
    stop)
        stop
        ;;
    status)
        status
        ;;
    *)
        echo -e "${YELLOW}用法: $0 {start|stop|status}${NC}"
        exit 1
        ;;
esac
