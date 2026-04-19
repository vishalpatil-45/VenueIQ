FROM node:20-alpine

WORKDIR /app

# Copy root package files
COPY package*.json ./

# Copy client package files
COPY client/package*.json ./client/

# Install all dependencies (root + client)
RUN npm ci

# Copy source code
COPY . .

# Build the React client
RUN npm run build

# Remove dev dependencies to reduce image size
RUN npm prune --production

EXPOSE 8080

ENV PORT=8080
ENV NODE_ENV=production

CMD ["node", "server/index.js"]
