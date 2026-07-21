# Admin Mobiles

Aplicación responsive para administrar inventario de celulares. El MVP permite registrar ingresos, buscar equipos y registrar retiros sin eliminar el IMEI ni su historial.

El dashboard obtiene el inventario actual, los equipos retirados, su valor y los últimos movimientos desde `GET /api/v1/dashboard`.

## Stack

- API: Go 1.23, `net/http`, pgx y Clean Architecture.
- Web: React, TypeScript y Vite; diseño adaptativo para móvil y escritorio.
- Datos: PostgreSQL 17 con migraciones SQL.
- Operación: Docker Compose y CI con GitHub Actions.

## Inicio rápido

Requisito: Docker Desktop.

```bash
docker compose up --build
```

Abre `http://localhost:3000`. La API expone salud en `http://localhost:3000/health`.

Para desarrollo local, copia `.env.example` a `.env`, inicia PostgreSQL y ejecuta:

```bash
go mod download
go run ./cmd/api
cd web
npm install
npm run dev
```

El servicio `migrate` aplica en orden las migraciones pendientes antes de iniciar la API. También reconoce volúmenes creados por versiones anteriores, por lo que no es necesario eliminar datos ni ejecutar SQL manualmente.

## Flujo del inventario

- `POST /api/v1/phones` registra el equipo y un movimiento de ingreso.
- `GET /api/v1/phones` permite buscar y filtrar equipos activos o retirados.
- `POST /api/v1/phones/{id}/withdraw` marca el equipo como retirado y registra el motivo opcional.

Los retiros no borran registros. El cambio de estado y el movimiento se guardan en una misma transacción para conservar la trazabilidad.

## Arquitectura

```text
cmd/api                       composición de dependencias
internal/phone/domain         entidades y reglas de negocio
internal/phone/application    casos de uso y puertos
internal/phone/infrastructure adaptador PostgreSQL
internal/platform             configuración, HTTP y base de datos
web                           interfaz React
migrations                    evolución del esquema
```

Las dependencias apuntan hacia el dominio. La capa de aplicación conoce una interfaz de repositorio, no PostgreSQL, facilitando pruebas y futuros adaptadores. Los importes se guardan como enteros en la unidad monetaria mínima para evitar errores de punto flotante.

## Calidad y convenciones

```bash
go test ./...
go vet ./...
cd web && npm run lint && npm run build
```

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/): `feat(scope): descripción`, y deben ser pequeños y atómicos. Ejemplos: `feat(api): add phone inventory use cases`, `feat(web): add responsive inventory dashboard`, `chore(dev): add containerized local environment`.

## Próximos módulos previstos

Usuarios y roles, proveedores, compras y ventas, reparaciones, sucursales, reportes y exportación quedan fuera del MVP. Cada módulo futuro puede añadirse bajo `internal/<modulo>` manteniendo su propio dominio y casos de uso.
