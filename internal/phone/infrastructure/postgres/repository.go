package postgres

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/josea/admin-mobiles/internal/phone/domain"
)

type Repository struct{ pool *pgxpool.Pool }

func NewRepository(pool *pgxpool.Pool) *Repository { return &Repository{pool: pool} }

const fields = `id::text, brand, model, imei, color, storage_gb, purchase_price, sale_price, status, notes, created_at, updated_at`

func scan(row pgx.Row) (domain.Phone, error) {
	var p domain.Phone
	err := row.Scan(&p.ID, &p.Brand, &p.Model, &p.IMEI, &p.Color, &p.StorageGB, &p.PurchasePrice, &p.SalePrice, &p.Status, &p.Notes, &p.CreatedAt, &p.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return p, domain.ErrNotFound
	}
	return p, err
}

func (r *Repository) Create(ctx context.Context, in domain.Input) (domain.Phone, error) {
	query := `INSERT INTO phones (brand,model,imei,color,storage_gb,purchase_price,sale_price,status,notes)
	VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ` + fields
	p, err := scan(r.pool.QueryRow(ctx, query, in.Brand, in.Model, in.IMEI, in.Color, in.StorageGB, in.PurchasePrice, in.SalePrice, in.Status, in.Notes))
	return p, translate(err)
}

func (r *Repository) List(ctx context.Context, f domain.Filter) (domain.Page, error) {
	where := `WHERE ($1 = '' OR brand ILIKE '%' || $1 || '%' OR model ILIKE '%' || $1 || '%' OR imei ILIKE '%' || $1 || '%') AND ($2 = '' OR status = NULLIF($2, '')::phone_status)`
	var total int
	if err := r.pool.QueryRow(ctx, `SELECT count(*) FROM phones `+where, f.Search, f.Status).Scan(&total); err != nil {
		return domain.Page{}, err
	}
	rows, err := r.pool.Query(ctx, `SELECT `+fields+` FROM phones `+where+` ORDER BY created_at DESC LIMIT $3 OFFSET $4`, f.Search, f.Status, f.PageSize, (f.Page-1)*f.PageSize)
	if err != nil {
		return domain.Page{}, err
	}
	defer rows.Close()
	items := make([]domain.Phone, 0)
	for rows.Next() {
		var p domain.Phone
		if err := rows.Scan(&p.ID, &p.Brand, &p.Model, &p.IMEI, &p.Color, &p.StorageGB, &p.PurchasePrice, &p.SalePrice, &p.Status, &p.Notes, &p.CreatedAt, &p.UpdatedAt); err != nil {
			return domain.Page{}, err
		}
		items = append(items, p)
	}
	return domain.Page{Items: items, Total: total, Page: f.Page, PageSize: f.PageSize}, rows.Err()
}

func (r *Repository) Get(ctx context.Context, id string) (domain.Phone, error) {
	return scan(r.pool.QueryRow(ctx, `SELECT `+fields+` FROM phones WHERE id = $1`, id))
}

func (r *Repository) Update(ctx context.Context, id string, in domain.Input) (domain.Phone, error) {
	query := `UPDATE phones SET brand=$2,model=$3,imei=$4,color=$5,storage_gb=$6,purchase_price=$7,sale_price=$8,status=$9,notes=$10,updated_at=now() WHERE id=$1 RETURNING ` + fields
	p, err := scan(r.pool.QueryRow(ctx, query, id, in.Brand, in.Model, in.IMEI, in.Color, in.StorageGB, in.PurchasePrice, in.SalePrice, in.Status, in.Notes))
	return p, translate(err)
}

func (r *Repository) Delete(ctx context.Context, id string) error {
	result, err := r.pool.Exec(ctx, `DELETE FROM phones WHERE id=$1`, id)
	if err != nil {
		return err
	}
	if result.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func translate(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return domain.ErrConflict
	}
	if err != nil {
		return fmt.Errorf("phone repository: %w", err)
	}
	return nil
}
