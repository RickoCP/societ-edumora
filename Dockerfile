FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
COPY . .
RUN npm run build && npm prune --omit=dev && npm cache clean --force
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["npm","start"]
