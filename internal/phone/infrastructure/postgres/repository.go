package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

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
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return domain.Phone{}, err
	}
	defer tx.Rollback(ctx)

	query := `INSERT INTO phones (brand,model,imei,color,storage_gb,purchase_price,sale_price,status,notes)
		VALUES ($1,$2,$3,$4,$5,$6,$7,'available',$8) RETURNING ` + fields
	p, err := scan(tx.QueryRow(ctx, query, in.Brand, in.Model, in.IMEI, in.Color, in.StorageGB, in.PurchasePrice, in.SalePrice, in.Notes))
	if err != nil {
		return domain.Phone{}, translate(err)
	}
	if _, err = tx.Exec(ctx, `INSERT INTO inventory_movements (phone_id,type,reference) VALUES ($1,'income','Registro de equipo')`, p.ID); err != nil {
		return domain.Phone{}, fmt.Errorf("create inventory movement: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Phone{}, err
	}
	return p, nil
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

func (r *Repository) Withdraw(ctx context.Context, id string, in domain.WithdrawalInput) (domain.Phone, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return domain.Phone{}, err
	}
	defer tx.Rollback(ctx)

	p, err := scan(tx.QueryRow(ctx, `SELECT `+fields+` FROM phones WHERE id=$1 FOR UPDATE`, id))
	if err != nil {
		return domain.Phone{}, err
	}
	if p.Status == domain.StatusWithdrawn {
		return domain.Phone{}, domain.ErrAlreadyWithdrawn
	}
	p, err = scan(tx.QueryRow(ctx, `UPDATE phones SET status='withdrawn',updated_at=now() WHERE id=$1 RETURNING `+fields, id))
	if err != nil {
		return domain.Phone{}, err
	}
	if _, err = tx.Exec(ctx, `INSERT INTO inventory_movements (phone_id,type,reference) VALUES ($1,'outcome',$2)`, id, in.Reason); err != nil {
		return domain.Phone{}, fmt.Errorf("create withdrawal movement: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Phone{}, err
	}
	return p, nil
}

func (r *Repository) Dashboard(ctx context.Context) (domain.Dashboard, error) {
	var result domain.Dashboard
	err := r.pool.QueryRow(ctx, `SELECT count(*),
		count(*) FILTER (WHERE status='available'),count(*) FILTER (WHERE status='withdrawn'),
		COALESCE(sum(purchase_price) FILTER (WHERE status='available'),0) FROM phones`).Scan(
		&result.Summary.Total, &result.Summary.Available, &result.Summary.Withdrawn, &result.Summary.InventoryValue)
	if err != nil {
		return result, fmt.Errorf("dashboard summary: %w", err)
	}

	brandRows, err := r.pool.Query(ctx, `SELECT brand,count(*) FROM phones WHERE status='available' GROUP BY brand ORDER BY count(*) DESC,brand`)
	if err != nil {
		return result, fmt.Errorf("dashboard brands: %w", err)
	}
	defer brandRows.Close()
	result.BrandDistribution = make([]domain.BrandDistribution, 0)
	for brandRows.Next() {
		var item domain.BrandDistribution
		if err := brandRows.Scan(&item.Brand, &item.Count); err != nil {
			return result, err
		}
		if result.Summary.Available > 0 {
			item.Percentage = float64(item.Count) * 100 / float64(result.Summary.Available)
		}
		result.BrandDistribution = append(result.BrandDistribution, item)
	}
	if err := brandRows.Err(); err != nil {
		return result, err
	}

	movementRows, err := r.pool.Query(ctx, `SELECT m.id::text,m.type,p.id::text,
		concat(p.brand,' ',p.model,' ',p.storage_gb,'GB ',p.color),p.imei,m.reference,m.occurred_at
		FROM inventory_movements m JOIN phones p ON p.id=m.phone_id
		WHERE m.type IN ('income','outcome') ORDER BY m.occurred_at DESC LIMIT 20`)
	if err != nil {
		return result, fmt.Errorf("dashboard movements: %w", err)
	}
	defer movementRows.Close()
	result.RecentMovements = make([]domain.Movement, 0)
	for movementRows.Next() {
		var item domain.Movement
		if err := movementRows.Scan(&item.ID, &item.Type, &item.PhoneID, &item.Phone, &item.IMEI, &item.Reference, &item.OccurredAt); err != nil {
			return result, err
		}
		result.RecentMovements = append(result.RecentMovements, item)
	}
	if err := movementRows.Err(); err != nil {
		return result, err
	}
	result.UpdatedAt = time.Now().UTC()
	return result, nil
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
