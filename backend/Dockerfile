FROM node:22-alpine AS base
WORKDIR /app

# bcrypt native build fallback if prebuilt binary is unavailable on Alpine
RUN apk add --no-cache python3 make g++ wget

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 4000

USER node
CMD ["node", "src/db/entrypoint.js"]
