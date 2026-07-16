# Backend Go

## Estructura preferida

Adaptar los nombres al repositorio. Para este stack, favorecer módulos por feature:

```text
cmd/api/main.go                         composition root
internal/<feature>/domain/              entidades, value objects, invariantes
internal/<feature>/application/         casos de uso y puertos consumidores
internal/<feature>/infrastructure/      PostgreSQL y otros adaptadores
internal/platform/httpserver/           routing, handlers y DTO HTTP compartidos
internal/platform/database/             conexión y lifecycle de pgx
migrations/                             evolución SQL
```

No crear un paquete genérico `models`, `utils` o `services` como contenedor heterogéneo. Mantener cada feature cohesionada.

## Responsabilidades

### Domain

- Usar tipos Go sin dependencias de `net/http`, pgx o SQL.
- Hacer explícitas las invariantes en constructores, métodos o value objects.
- Evitar tags JSON/DB en entidades si fuerzan un modelo único para varias fronteras.
- Representar importes como enteros en unidad mínima cuando corresponda.

### Application

- Implementar un caso de uso por intención del actor o agrupar operaciones cohesionadas en un servicio pequeño.
- Definir interfaces junto al código que las consume.
- Aceptar `context.Context` como primer parámetro en operaciones con I/O; no almacenarlo en structs.
- Exponer errores semánticos para not-found, conflict, validation y forbidden.
- No devolver tipos pgx, filas SQL ni respuestas HTTP.

Ejemplo de puerto consumidor:

```go
type PhoneRepository interface {
    Save(ctx context.Context, phone domain.Phone) error
    ByID(ctx context.Context, id domain.PhoneID) (domain.Phone, error)
}
```

Preferir interfaces mínimas. No crear interfaces para entidades o DTO sin comportamiento sustituible.

### Infrastructure y presentation

- Implementar repositorios pgx y mapear filas a tipos de dominio de forma explícita.
- Mantener transacciones en el nivel que conoce la unidad de trabajo; exponer un puerto transaccional si el caso de uso coordina varios repositorios.
- Decodificar y validar forma/sintaxis HTTP en el handler; validar invariantes en dominio/aplicación.
- Traducir errores a RFC/problem details o al contrato HTTP existente en un único lugar.
- Configurar rutas, pool, repositorios y servicios en `cmd/api` o un bootstrap equivalente.

## Pruebas y verificación

- Domain: table-driven tests de invariantes, sin mocks.
- Application: fakes o stubs escritos a mano para puertos pequeños; probar resultados e interacciones relevantes.
- PostgreSQL: tests de integración contra esquema real para queries, constraints y mapping.
- HTTP: `httptest` para contrato, status, headers y serialización.

Ejecutar según disponibilidad:

```text
gofmt sobre archivos Go modificados
go test ./...
go vet ./...
```

Comprobar además que paquetes de dominio/aplicación no importen infraestructura y que `cmd/api` sea el lugar principal donde se eligen implementaciones concretas.
