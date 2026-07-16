package application_test

import (
	"context"
	"testing"

	"github.com/josea/admin-mobiles/internal/phone/application"
	"github.com/josea/admin-mobiles/internal/phone/domain"
)

type repositoryStub struct{ created domain.Input }

func (r *repositoryStub) Create(_ context.Context, in domain.Input) (domain.Phone, error) {
	r.created = in
	return domain.Phone{Brand: in.Brand}, nil
}
func (*repositoryStub) List(context.Context, domain.Filter) (domain.Page, error) {
	return domain.Page{}, nil
}
func (*repositoryStub) Get(context.Context, string) (domain.Phone, error) { return domain.Phone{}, nil }
func (*repositoryStub) Update(context.Context, string, domain.Input) (domain.Phone, error) {
	return domain.Phone{}, nil
}
func (*repositoryStub) Delete(context.Context, string) error { return nil }

func TestCreateRejectsInvalidInput(t *testing.T) {
	service := application.NewService(&repositoryStub{})
	_, fields, err := service.Create(context.Background(), domain.Input{})
	if err != application.ErrValidation {
		t.Fatalf("expected validation error, got %v", err)
	}
	if fields["brand"] == "" || fields["imei"] == "" {
		t.Fatalf("expected field errors, got %#v", fields)
	}
}

func TestCreateDelegatesValidInput(t *testing.T) {
	repository := &repositoryStub{}
	service := application.NewService(repository)
	input := domain.Input{Brand: "Apple", Model: "iPhone 15", IMEI: "123456789012345", StorageGB: 128, Status: domain.StatusAvailable}
	phone, _, err := service.Create(context.Background(), input)
	if err != nil {
		t.Fatal(err)
	}
	if phone.Brand != "Apple" || repository.created.IMEI != input.IMEI {
		t.Fatal("valid input was not delegated")
	}
}
