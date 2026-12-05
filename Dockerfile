FROM node:20-slim

WORKDIR /app

COPY Code/package*.json ./
RUN npm ci --omit=dev

COPY Code/ ./

RUN mkdir -p public/uploads/images public/uploads/videos

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "start"]
