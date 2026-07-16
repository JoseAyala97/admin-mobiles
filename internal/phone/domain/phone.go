package domain

import (
	"errors"
	"strings"
	"time"
)

var (
	ErrNotFound = errors.New("phone not found")
	ErrConflict = errors.New("IMEI already exists")
)

type Status string

const (
	StatusAvailable Status = "available"
	StatusReserved  Status = "reserved"
	StatusSold      Status = "sold"
	StatusRepair    Status = "repair"
)

type Phone struct {
	ID            string    `json:"id"`
	Brand         string    `json:"brand"`
	Model         string    `json:"model"`
	IMEI          string    `json:"imei"`
	Color         string    `json:"color"`
	StorageGB     int       `json:"storageGb"`
	PurchasePrice int64     `json:"purchasePrice"`
	SalePrice     int64     `json:"salePrice"`
	Status        Status    `json:"status"`
	Notes         string    `json:"notes"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

type Input struct {
	Brand         string `json:"brand"`
	Model         string `json:"model"`
	IMEI          string `json:"imei"`
	Color         string `json:"color"`
	StorageGB     int    `json:"storageGb"`
	PurchasePrice int64  `json:"purchasePrice"`
	SalePrice     int64  `json:"salePrice"`
	Status        Status `json:"status"`
	Notes         string `json:"notes"`
}

func (i Input) Validate() map[string]string {
	errs := map[string]string{}
	if strings.TrimSpace(i.Brand) == "" {
		errs["brand"] = "La marca es obligatoria"
	}
	if strings.TrimSpace(i.Model) == "" {
		errs["model"] = "El modelo es obligatorio"
	}
	if len(i.IMEI) != 15 {
		errs["imei"] = "El IMEI debe tener 15 dígitos"
	} else {
		for _, r := range i.IMEI {
			if r < '0' || r > '9' {
				errs["imei"] = "El IMEI debe contener solo números"
				break
			}
		}
	}
	if i.StorageGB <= 0 {
		errs["storageGb"] = "La capacidad debe ser mayor que cero"
	}
	if i.PurchasePrice < 0 {
		errs["purchasePrice"] = "El precio no puede ser negativo"
	}
	if i.SalePrice < 0 {
		errs["salePrice"] = "El precio no puede ser negativo"
	}
	if i.Status != StatusAvailable && i.Status != StatusReserved && i.Status != StatusSold && i.Status != StatusRepair {
		errs["status"] = "Estado inválido"
	}
	return errs
}

type Filter struct {
	Search         string
	Status         Status
	Page, PageSize int
}
type Page struct {
	Items    []Phone `json:"items"`
	Total    int     `json:"total"`
	Page     int     `json:"page"`
	PageSize int     `json:"pageSize"`
}
