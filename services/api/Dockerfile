FROM alpine:3.22 AS runtime-base
RUN apk add --no-cache ca-certificates tzdata wget && adduser -D -u 10001 app
ENV TZ=America/El_Salvador API_ADDR=:8080 APP_ENV=production
WORKDIR /app
COPY db/migrations ./db/migrations
COPY --chmod=755 services/api/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
USER app
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["api"]

FROM runtime-base AS prebuilt
COPY --from=binaries / /usr/local/bin/

FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.work go.work.sum ./
COPY services/api/go.mod services/api/go.sum services/api/
RUN --mount=type=cache,target=/go/pkg/mod \
    cd services/api && go mod download
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    cd services/api \
    && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/goose github.com/pressly/goose/v3/cmd/goose
COPY services/api services/api
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    cd services/api \
    && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api \
    && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/seed ./cmd/seed

FROM runtime-base AS final
COPY --from=build /out/ /usr/local/bin/
