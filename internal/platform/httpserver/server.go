package httpserver

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/josea/admin-mobiles/internal/config"
	"github.com/josea/admin-mobiles/internal/phone/application"
	"github.com/josea/admin-mobiles/internal/phone/domain"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Server struct {
	cfg     config.Config
	logger  *slog.Logger
	service *application.Service
	db      *pgxpool.Pool
}

func New(cfg config.Config, logger *slog.Logger, service *application.Service, db *pgxpool.Pool) *Server {
	return &Server{cfg, logger, service, db}
}

func (s *Server) Run(ctx context.Context) error {
	server := &http.Server{Addr: ":" + s.cfg.HTTPPort, Handler: s.routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second}
	errorsCh := make(chan error, 1)
	go func() {
		s.logger.Info("http server started", "port", s.cfg.HTTPPort)
		errorsCh <- server.ListenAndServe()
	}()
	select {
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return server.Shutdown(shutdownCtx)
	case err := <-errorsCh:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	}
}

func (s *Server) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", s.health)
	mux.HandleFunc("GET /api/v1/phones", s.list)
	mux.HandleFunc("POST /api/v1/phones", s.create)
	mux.HandleFunc("GET /api/v1/phones/{id}", s.get)
	mux.HandleFunc("PUT /api/v1/phones/{id}", s.update)
	mux.HandleFunc("DELETE /api/v1/phones/{id}", s.delete)
	return s.recover(s.log(s.cors(mux)))
}

func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), time.Second)
	defer cancel()
	if err := s.db.Ping(ctx); err != nil {
		problem(w, 503, "Servicio no disponible", "La base de datos no responde", nil)
		return
	}
	write(w, 200, map[string]string{"status": "ok"})
}
func (s *Server) list(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	size, _ := strconv.Atoi(r.URL.Query().Get("pageSize"))
	result, err := s.service.List(r.Context(), domain.Filter{Search: r.URL.Query().Get("search"), Status: domain.Status(r.URL.Query().Get("status")), Page: page, PageSize: size})
	if err != nil {
		s.internal(w, err)
		return
	}
	write(w, 200, result)
}
func (s *Server) create(w http.ResponseWriter, r *http.Request) { s.save(w, r, "", false) }
func (s *Server) update(w http.ResponseWriter, r *http.Request) {
	s.save(w, r, r.PathValue("id"), true)
}
func (s *Server) save(w http.ResponseWriter, r *http.Request, id string, updating bool) {
	var input domain.Input
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		problem(w, 400, "Solicitud inválida", "El cuerpo JSON no es válido", nil)
		return
	}
	var phone domain.Phone
	var fields map[string]string
	var err error
	if updating {
		phone, fields, err = s.service.Update(r.Context(), id, input)
	} else {
		phone, fields, err = s.service.Create(r.Context(), input)
	}
	if errors.Is(err, application.ErrValidation) {
		problem(w, 422, "Datos inválidos", "Revisa los campos indicados", fields)
		return
	}
	if !s.handleDomain(w, err) {
		return
	}
	status := 200
	if !updating {
		status = 201
	}
	write(w, status, phone)
}
func (s *Server) get(w http.ResponseWriter, r *http.Request) {
	p, err := s.service.Get(r.Context(), r.PathValue("id"))
	if !s.handleDomain(w, err) {
		return
	}
	write(w, 200, p)
}
func (s *Server) delete(w http.ResponseWriter, r *http.Request) {
	if !s.handleDomain(w, s.service.Delete(r.Context(), r.PathValue("id"))) {
		return
	}
	w.WriteHeader(204)
}
func (s *Server) handleDomain(w http.ResponseWriter, err error) bool {
	if err == nil {
		return true
	}
	if errors.Is(err, domain.ErrNotFound) {
		problem(w, 404, "No encontrado", "El celular no existe", nil)
		return false
	}
	if errors.Is(err, domain.ErrConflict) {
		problem(w, 409, "IMEI duplicado", "Ya existe un celular con ese IMEI", nil)
		return false
	}
	s.internal(w, err)
	return false
}
func (s *Server) internal(w http.ResponseWriter, err error) {
	s.logger.Error("request failed", "error", err)
	problem(w, 500, "Error interno", "No pudimos completar la solicitud", nil)
}
func write(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func problem(w http.ResponseWriter, status int, title, detail string, fields map[string]string) {
	write(w, status, map[string]any{"status": status, "title": title, "detail": detail, "fields": fields})
}
func (s *Server) cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		for _, allowed := range s.cfg.AllowedOrigins {
			if strings.TrimSpace(allowed) == origin {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Set("Vary", "Origin")
				break
			}
		}
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(204)
			return
		}
		next.ServeHTTP(w, r)
	})
}
func (s *Server) log(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		s.logger.Info("request", "method", r.Method, "path", r.URL.Path, "duration", time.Since(start).String())
	})
}
func (s *Server) recover(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if value := recover(); value != nil {
				s.internal(w, fmt.Errorf("panic: %v", value))
			}
		}()
		next.ServeHTTP(w, r)
	})
}
