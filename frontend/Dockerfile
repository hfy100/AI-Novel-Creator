# 构建阶段
FROM node:22-alpine AS builder

WORKDIR /app

# 接收构建参数
ARG VITE_API_KEY
ARG VITE_API_BASE_URL=""

# 设置npm镜像
RUN npm config set registry https://registry.npmmirror.com

# 设置环境变量供构建时使用
ENV VITE_API_KEY=$VITE_API_KEY
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# 复制依赖文件
COPY package*.json ./

# 安装依赖
RUN npm install --prefer-offline --no-audit

# 复制源代码
COPY . .

# 构建生产版本
RUN npm run build

# 生产阶段
FROM nginx:alpine

# 复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 复制nginx配置模板
COPY nginx.conf /etc/nginx/conf.d/default.conf.template
COPY security-headers.conf /etc/nginx/conf.d/security-headers.conf

# 创建启动脚本（使用 envsubst 注入 API Key，仅替换指定变量避免影响 nginx 变量）
RUN mkdir -p /app && \
    echo '#!/bin/sh' > /app/entrypoint.sh && \
    echo 'envsubst "\$API_PROXY_KEY" < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf' >> /app/entrypoint.sh && \
    echo 'exec nginx -g "daemon off;"' >> /app/entrypoint.sh && \
    chmod +x /app/entrypoint.sh

# 暴露端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost/health || exit 1

CMD ["/app/entrypoint.sh"]