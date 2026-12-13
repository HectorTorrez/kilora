// Package database administra el pool de conexiones a PostgreSQL.
package database

import (
	"context"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	defaultMaxConns int32 = 25
	defaultMinConns int32 = 2
	maxAllowedConns int32 = 500
)

func parsePoolBounds(getenv func(string) string) (int32, int32, error) {
	maxConns := defaultMaxConns
	minConns := defaultMinConns

	if raw := strings.TrimSpace(getenv("DB_MAX_CONNS")); raw != "" {
		v, err := strconv.Atoi(raw)
		if err != nil || v < 1 || v > int(maxAllowedConns) {
			return 0, 0, fmt.Errorf("DB_MAX_CONNS inválido: debe ser un entero entre 1 y %d", maxAllowedConns)
		}
		maxConns = int32(v)
	}

	minSet := false
	if raw := strings.TrimSpace(getenv("DB_MIN_CONNS")); raw != "" {
		v, err := strconv.Atoi(raw)
		if err != nil || v < 0 || v > int(maxAllowedConns) {
			return 0, 0, fmt.Errorf("DB_MIN_CONNS inválido: debe ser un entero entre 0 y %d", maxAllowedConns)
		}
		minConns = int32(v)
		minSet = true
	}

	if minConns > maxConns {
		if minSet {
			return 0, 0, fmt.Errorf("DB_MIN_CONNS (%d) no puede ser mayor que DB_MAX_CONNS (%d)", minConns, maxConns)
		}
		minConns = maxConns
	}

	return maxConns, minConns, nil
}

func Connect(ctx context.Context, url string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, fmt.Errorf("configuración de base de datos inválida: %w", err)
	}
	maxConns, minConns, err := parsePoolBounds(os.Getenv)
	if err != nil {
		return nil, err
	}
	cfg.MaxConns = maxConns
	cfg.MinConns = minConns
	cfg.MaxConnLifetime = time.Hour
	cfg.MaxConnLifetimeJitter = 5 * time.Minute
	cfg.MaxConnIdleTime = 15 * time.Minute

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("no se pudo crear el pool: %w", err)
	}

	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := pool.Ping(pingCtx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("no se pudo conectar a PostgreSQL: %w", err)
	}

	return pool, nil
}
