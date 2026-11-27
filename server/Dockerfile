FROM node:24-alpine
ENV NODE_ENV=production NODE_NO_WARNINGS=1
WORKDIR /app
COPY server/server.js server/backup.js ./
COPY index.html style.css app.js srs.js merge.js quiz.js sync.js sw.js data.json manifest.json ./public/
COPY fonts ./public/fonts
COPY icons ./public/icons
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node","server.js"]
