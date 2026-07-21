package application_test

import (
	"context"
	"testing"

	"github.com/josea/admin-mobiles/internal/phone/application"
	"github.com/josea/admin-mobiles/internal/phone/domain"
)

type repositoryStub struct {
	created   domain.Input
	withdrawn domain.WithdrawalInput
}

func (r *repositoryStub) Create(_ context.Context, in domain.Input) (domain.Phone, error) {
	r.created = in
	return domain.Phone{Brand: in.Brand}, nil
}
func (*repositoryStub) List(context.Context, domain.Filter) (domain.Page, error) {
	return domain.Page{}, nil
}
func (*repositoryStub) Get(context.Context, string) (domain.Phone, error) { return domain.Phone{}, nil }
func (r *repositoryStub) Withdraw(_ context.Context, _ string, in domain.WithdrawalInput) (domain.Phone, error) {
	r.withdrawn = in
	return domain.Phone{Status: domain.StatusWithdrawn}, nil
}
func (*repositoryStub) Dashboard(context.Context) (domain.Dashboard, error) {
	return domain.Dashboard{}, nil
}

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
	input := domain.Input{Brand: "Apple", Model: "iPhone 15", IMEI: "123456789012345", StorageGB: 128}
	phone, _, err := service.Create(context.Background(), input)
	if err != nil {
		t.Fatal(err)
	}
	if phone.Brand != "Apple" || repository.created.IMEI != input.IMEI {
		t.Fatal("valid input was not delegated")
	}
}

func TestWithdrawRejectsLongReason(t *testing.T) {
	service := application.NewService(&repositoryStub{})
	_, fields, err := service.Withdraw(context.Background(), "phone-id", domain.WithdrawalInput{Reason: string(make([]byte, 161))})
	if err != application.ErrValidation || fields["reason"] == "" {
		t.Fatalf("expected reason validation error, got %v and %#v", err, fields)
	}
}

func TestWithdrawDelegatesValidInput(t *testing.T) {
	repository := &repositoryStub{}
	service := application.NewService(repository)
	phone, _, err := service.Withdraw(context.Background(), "phone-id", domain.WithdrawalInput{Reason: "Entrega al propietario"})
	if err != nil {
		t.Fatal(err)
	}
	if phone.Status != domain.StatusWithdrawn || repository.withdrawn.Reason != "Entrega al propietario" {
		t.Fatal("valid withdrawal was not delegated")
	}
}
