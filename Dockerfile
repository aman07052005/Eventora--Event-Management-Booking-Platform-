FROM node:24-alpine AS client-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-alpine AS server-dependencies
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine AS production
ENV NODE_ENV=production PORT=10000
WORKDIR /app
COPY --from=server-dependencies --chown=node:node /app/server/node_modules ./server/node_modules
COPY --chown=node:node server/package.json server/config.js server/app.js server/server.js ./server/
COPY --chown=node:node server/controllers ./server/controllers
COPY --chown=node:node server/middleware ./server/middleware
COPY --chown=node:node server/models ./server/models
COPY --chown=node:node server/routes ./server/routes
COPY --chown=node:node server/utils ./server/utils
COPY --from=client-build --chown=node:node /app/client/dist ./client/dist
USER node
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/server.js"]
