FROM node:24-bookworm-slim AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci

FROM deps AS build
WORKDIR /app

ARG BACKEND_INTERNAL_URL=http://backend-prod:3000
ENV BACKEND_INTERNAL_URL=${BACKEND_INTERNAL_URL}

COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
ENV HOSTNAME=0.0.0.0
ENV BACKEND_INTERNAL_URL=http://backend-prod:3000
ENV SMARTSENSE_API_BASE_URL=http://backend-prod:3000

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public

EXPOSE 4000

CMD ["node", "server.js"]
