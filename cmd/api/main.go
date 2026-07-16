package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/josea/admin-mobiles/internal/config"
	"github.com/josea/admin-mobiles/internal/phone/application"
	"github.com/josea/admin-mobiles/internal/phone/infrastructure/postgres"
	"github.com/josea/admin-mobiles/internal/platform/database"
	"github.com/josea/admin-mobiles/internal/platform/httpserver"
)

func main() {
	cfg := config.Load()
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("database connection failed", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	service := application.NewService(postgres.NewRepository(pool))
	server := httpserver.New(cfg, logger, service, pool)
	if err := server.Run(ctx); err != nil {
		logger.Error("server stopped", "error", err)
		os.Exit(1)
	}
}
