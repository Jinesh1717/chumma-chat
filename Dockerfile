# Production Multi-stage Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root, server, and client package files
COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

# Install dependencies
RUN npm --prefix server install
RUN npm --prefix client install

# Copy source code
COPY server/ ./server/
COPY client/ ./client/

# Build client and server
RUN npm --prefix server run build
RUN npm --prefix client run build

# Runner stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
ENV ALLOWED_DOMAIN=gecidukki.ac.in

COPY --from=builder /app/package.json ./
COPY --from=builder /app/server/package.json ./server/
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/server/node_modules ./server/node_modules

EXPOSE 4000

CMD ["node", "server/dist/server.js"]
