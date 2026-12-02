# Coolify / Docker: build the Vite app, then run the Node server (API + admin + static site) in one container
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=80 \
    TRUST_PROXY=1
COPY --from=build /app/dist ./dist
COPY server ./server
# Roster + visitor enquiries live here: mount a persistent volume at /app/server/data
RUN mkdir -p /app/server/data
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/api/employees >/dev/null || exit 1
CMD ["node", "server/index.mjs"]
