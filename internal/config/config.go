package config

import (
	"os"
	"strings"
)

type Config struct {
	Environment    string
	HTTPPort       string
	DatabaseURL    string
	AllowedOrigins []string
}

func Load() Config {
	return Config{
		Environment:    value("APP_ENV", "development"),
		HTTPPort:       value("HTTP_PORT", "8080"),
		DatabaseURL:    value("DATABASE_URL", "postgres://mobiles:mobiles@localhost:5432/mobiles?sslmode=disable"),
		AllowedOrigins: strings.Split(value("CORS_ALLOWED_ORIGINS", "http://localhost:5173"), ","),
	}
}

func value(key, fallback string) string {
	if current := os.Getenv(key); current != "" {
		return current
	}
	return fallback
}
