# Local, fictional catalog only. This image is never used by the release stack.
FROM node:24.19.0-bookworm-slim
WORKDIR /srv
RUN npm install -g pnpm@11.25.0 && chown node:node /srv
USER node
ENV NEXT_TELEMETRY_DISABLED=1 STORE_ORIGIN=http://localhost:3000 ADMIN_ORIGIN=http://localhost:3001 \
    NEXT_PUBLIC_API_URL=http://localhost:4000 API_URL=http://127.0.0.1:4000 INDEX_STORE=false NEXT_PUBLIC_METRICS=false
COPY --chown=node:node . .
RUN test -f apps/storefront/public/demo/optical.webp && test ! -f .env && pnpm install --frozen-lockfile && pnpm build
ENV MONGO_URL="mongodb://mongo:27017/youssef_docker_demo?replicaSet=rs0&directConnection=true" \
    REDIS_URL=redis://redis:6379 BIND_HOST=0.0.0.0 ALLOW_DEMO=true
HEALTHCHECK --interval=8s --timeout=6s --start-period=90s --retries=5 CMD ["node","infra/docker/check-demo.cjs"]
CMD ["bash","infra/docker/demo.sh"]
