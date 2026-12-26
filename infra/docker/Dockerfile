FROM node:24.19.0-bookworm-slim AS build
WORKDIR /srv
RUN npm install -g pnpm@11.25.0
COPY . .
RUN pnpm install --frozen-lockfile
ARG APP
ARG STORE_ORIGIN
ARG ADMIN_ORIGIN
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_METRICS=false
ENV CONTAINER_BUILD=1 NEXT_TELEMETRY_DISABLED=1 API_URL=http://api:4000
RUN pnpm --filter @ye/$APP build
# Keep only traced Next files and an independent API production tree.
RUN if [ "$APP" = api ]; then pnpm --filter @ye/api deploy --legacy --prod /runtime && cp -r apps/api/dist /runtime/ ; else \
  mkdir -p /runtime/apps/$APP/.next && cp -r apps/$APP/.next/standalone/. /runtime/ && \
  cp -r apps/$APP/.next/static /runtime/apps/$APP/.next/ && cp -r apps/$APP/public /runtime/apps/$APP/ ; fi

FROM node:24.19.0-bookworm-slim
ARG APP
WORKDIR /srv
COPY --from=build --chown=node:node /runtime/ ./
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 APP=$APP
USER node
CMD ["sh","-ec","if [ \"$APP\" = api ]; then exec node dist/main.cjs; else exec node apps/$APP/server.js; fi"]
