package application

import (
	"context"
	"errors"

	"github.com/josea/admin-mobiles/internal/phone/domain"
)

var ErrValidation = errors.New("validation error")

type Repository interface {
	Create(context.Context, domain.Input) (domain.Phone, error)
	List(context.Context, domain.Filter) (domain.Page, error)
	Get(context.Context, string) (domain.Phone, error)
	Update(context.Context, string, domain.Input) (domain.Phone, error)
	Delete(context.Context, string) error
}

type Service struct{ repository Repository }

func NewService(repository Repository) *Service { return &Service{repository: repository} }
func (s *Service) Create(ctx context.Context, input domain.Input) (domain.Phone, map[string]string, error) {
	if fields := input.Validate(); len(fields) > 0 {
		return domain.Phone{}, fields, ErrValidation
	}
	phone, err := s.repository.Create(ctx, input)
	return phone, nil, err
}
func (s *Service) List(ctx context.Context, filter domain.Filter) (domain.Page, error) {
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.PageSize < 1 || filter.PageSize > 100 {
		filter.PageSize = 20
	}
	return s.repository.List(ctx, filter)
}
func (s *Service) Get(ctx context.Context, id string) (domain.Phone, error) {
	return s.repository.Get(ctx, id)
}
func (s *Service) Update(ctx context.Context, id string, input domain.Input) (domain.Phone, map[string]string, error) {
	if fields := input.Validate(); len(fields) > 0 {
		return domain.Phone{}, fields, ErrValidation
	}
	phone, err := s.repository.Update(ctx, id, input)
	return phone, nil, err
}
func (s *Service) Delete(ctx context.Context, id string) error { return s.repository.Delete(ctx, id) }
