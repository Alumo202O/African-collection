FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
# Build with the repository root as the Docker context.
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY backend/ ./
EXPOSE 10000
CMD ["npm", "start"]