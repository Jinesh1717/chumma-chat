# Production Multi-stage Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm --prefix server install
RUN npm --prefix client install

COPY server/ ./server/
COPY client/ ./client/

RUN npm --prefix server run build
RUN npm --prefix client run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
ENV ALLOWED_DOMAIN=gecidukki.ac.in
ENV MODERATION_LLM_ENABLED=false

COPY --from=builder /app/package.json ./
COPY --from=builder /app/server/package.json ./server/
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/server/node_modules ./server/node_modules

EXPOSE 4000

CMD ["node", "server/dist/server.js"]
