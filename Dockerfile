# syntax=docker/dockerfile:1
# AutoSphere storefront: Vite build served by nginx.
# Vite bakes VITE_* values into the JavaScript at build time, so pass them as build args:
#   docker build --build-arg VITE_API_URL=https://api.example.com/api/v1 -t autosphere-web .
#   docker run -p 8080:8080 autosphere-web

ARG NODE_VERSION=24

# ---- 1. Build the static site ----
FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app
COPY package.json yarn.lock ./
RUN corepack enable && yarn install --frozen-lockfile --network-timeout 600000
COPY . .

ARG VITE_API_URL
ARG VITE_DEMO_USER_EMAIL=""
ARG VITE_DEMO_USER_PASSWORD=""
ARG VITE_DEMO_ADMIN_EMAIL=""
ARG VITE_DEMO_ADMIN_PASSWORD=""
RUN test -n "$VITE_API_URL" || (echo "Build arg VITE_API_URL is required (e.g. https://your-api.onrender.com/api/v1)" && exit 1)
ENV VITE_API_URL=$VITE_API_URL \
    VITE_DEMO_USER_EMAIL=$VITE_DEMO_USER_EMAIL \
    VITE_DEMO_USER_PASSWORD=$VITE_DEMO_USER_PASSWORD \
    VITE_DEMO_ADMIN_EMAIL=$VITE_DEMO_ADMIN_EMAIL \
    VITE_DEMO_ADMIN_PASSWORD=$VITE_DEMO_ADMIN_PASSWORD
RUN yarn build

# ---- 2. Serve it with nginx ----
FROM nginx:1.29-alpine AS runtime
# Render (and most hosts) tell the container which port to use through $PORT.
ENV PORT=8080
# The nginx image fills ${PORT} into templates/*.template at start-up.
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" || exit 1
