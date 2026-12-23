FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000
ENV SQLITE_DB_PATH=/app/data/college.db

EXPOSE 4000

CMD ["node", "server/index.mjs"]
