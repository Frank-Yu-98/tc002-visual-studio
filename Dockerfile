FROM nginx:alpine

# 直接使用仓库中的 nginx.conf，保证代理与路由规则完全一致
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 复制构建好的静态产物
COPY dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]