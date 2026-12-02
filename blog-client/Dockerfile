FROM node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY public public
COPY src src
COPY index.html vite.config.mjs ./
RUN npm run build

FROM ghcr.io/nginx/nginx-unprivileged:1.30.8-alpine@sha256:637c35e46af7bc0dd3d3bcf7162e004e13ab3b370fde7cd416e2ac410b5a985a
# Apply security patches from the pinned base image's Alpine release.
USER root
RUN apk add --no-cache --upgrade \
        brotli-libs curl libcurl libxslt musl musl-utils zlib \
        'libexpat>=2.10.0-r0' \
        'busybox>=1.37.0-r32' \
        'busybox-binsh>=1.37.0-r32' \
        'ssl_client>=1.37.0-r32'
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/build /usr/share/nginx/html
USER 101
EXPOSE 8080
