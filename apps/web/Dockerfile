FROM node:24-alpine AS runtime-base
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 TZ=America/El_Salvador
WORKDIR /app
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]

FROM runtime-base AS prebuilt
COPY --from=output --chown=node:node / ./.output

FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /src
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter web...
COPY apps/web apps/web
COPY packages/contracts packages/contracts
ARG VITE_SITE_URL=https://kilora.dev
ARG VITE_API_URL=
ENV VITE_SITE_URL=$VITE_SITE_URL VITE_API_URL=$VITE_API_URL
RUN pnpm --filter web build

FROM runtime-base AS final
COPY --from=build --chown=node:node /src/apps/web/.output ./.output
