FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev
COPY start.mjs ./
ENV NODE_ENV=production
CMD ["node", "start.mjs"]
