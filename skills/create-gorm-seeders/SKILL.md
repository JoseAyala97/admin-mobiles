---
name: create-gorm-seeders
description: Diseñar, implementar, revisar y probar seeders de datos en aplicaciones Go que usan GORM. Usar al crear comandos de inicialización, catálogos, datos base, fixtures de desarrollo o bootstrap por ambiente; al reemplazar scripts shell/SQL o datos hardcodeados; y al corregir seeders no idempotentes, inseguros o acoplados a IDs internos.
---

# Crear seeders con Go y GORM

Crear seeders repetibles, observables y seguros. Implementar la ejecución como código Go normal y cargar los registros desde fuentes declarativas configurables; no generar scripts shell, bloques SQL incrustados ni listas de datos quemadas en el código.

## Flujo obligatorio

1. Inspeccionar `go.mod`, configuración, modelos GORM, restricciones únicas, relaciones, migraciones y arquitectura antes de editar.
2. Confirmar que el proyecto usa GORM. Si todavía no lo usa, explicar el cambio de dependencia y evitar introducir GORM solo para sembrar datos sin autorización explícita.
3. Identificar el propósito y ambiente del seeder: datos obligatorios, catálogo, desarrollo, pruebas o demo.
4. Definir una clave natural o estable por entidad. Añadir una restricción única mediante la migración correspondiente cuando la idempotencia dependa de ella.
5. Diseñar una fuente externa validada: JSON, YAML, CSV, archivo embebido con `go:embed`, variable de entorno o proveedor de configuración. Mantener secretos fuera de los fixtures.
6. Implementar un comando Go explícito, normalmente `cmd/seed`, que reciba contexto, configuración, ruta/perfil de datos y una conexión `*gorm.DB`.
7. Ejecutar cada unidad lógica dentro de `db.WithContext(ctx).Transaction(...)` y respetar el orden de dependencias.
8. Aplicar una política explícita por dataset: insertar si falta, actualizar campos administrados o rechazar conflictos. No sobrescribir datos operativos por accidente.
9. Añadir modo `dry-run` cuando el impacto sea amplio y emitir conteos de creados, actualizados, omitidos y fallidos sin imprimir secretos.
10. Probar primera ejecución, repetición sin cambios, actualización controlada, rollback por error y cancelación de contexto.
11. Ejecutar `gofmt`, pruebas enfocadas y las verificaciones del repositorio.

## Reglas de implementación

- Mantener el dominio y la aplicación independientes de GORM; ubicar modelos/adaptadores GORM y el ejecutor del seeder en infraestructura o en el comando.
- Reutilizar la fábrica de configuración y conexión de la aplicación. No duplicar DSN, credenciales, nombres de esquema ni opciones de pool.
- Usar `gorm.io/gorm/clause.OnConflict` con columnas de conflicto explícitas. Evitar `Save`, `FirstOrCreate` o `Assign` si pueden actualizar columnas que el seeder no administra.
- Resolver relaciones por claves naturales, no por IDs autoincrementales asumidos.
- Validar todo el dataset antes de abrir la transacción: campos requeridos, duplicados, referencias, enums y formato.
- Procesar lotes con tamaño configurable cuando el volumen lo requiera. No asumir que todo cabe en memoria.
- Hacer que el perfil o archivo de datos sea obligatorio en producción. Requerir una confirmación explícita adicional para datos destructivos o de demo.
- Mantener migraciones estructurales y seeders separados. El seeder puede comprobar compatibilidad de esquema, pero no debe ejecutar `AutoMigrate` silenciosamente.
- Propagar errores con contexto mediante `%w`; devolver un código de salida distinto de cero ante cualquier fallo.
- No borrar filas ausentes del fixture salvo que exista un modo de reconciliación explícito, acotado y confirmado.

## Política contra valores quemados

Rechazar implementaciones que incluyan registros de negocio directamente en slices Go, heredocs shell, sentencias SQL literales o IDs fijos. Se permiten constantes técnicas pequeñas —por ejemplo, nombres de perfil o tamaños predeterminados— cuando sean configurables y no representen datos de negocio, credenciales ni decisiones por ambiente.

Si se necesita distribuir un dataset por defecto, guardarlo como archivo versionado bajo una ruta clara, validarlo y cargarlo mediante una interfaz `Source`. Usar `go:embed` solo para empaquetar ese archivo, no para ocultar datos dentro del código.

## Diseño recomendado

Separar responsabilidades con interfaces pequeñas:

```go
type Source[T any] interface {
	Load(context.Context) ([]T, error)
}

type Seeder interface {
	Name() string
	Run(context.Context, *gorm.DB) (Result, error)
}

type Result struct {
	Created int
	Updated int
	Skipped int
}
```

Adaptar los nombres al proyecto. No crear abstracciones genéricas si existe un único dataset simple; conservar siempre la separación entre carga, validación, mapeo y persistencia.

## Estrategia de pruebas

- Probar el cargador y validador sin base de datos.
- Probar la política de conflicto con una base compatible con producción; no asumir que SQLite reproduce PostgreSQL o MySQL.
- Ejecutar el seeder dos veces y verificar que la segunda ejecución no duplique ni modifique columnas no administradas.
- Forzar un error intermedio y comprobar rollback total.
- Verificar relaciones usando claves naturales y fixtures con orden adverso cuando el diseño lo permita.
- Evitar mocks de GORM para probar SQL; preferir integración acotada y repositorios/fuentes falsos solo en los límites propios.

## Entrega

Informar los archivos creados o modificados, fuente de datos, clave de idempotencia, política de actualización, comando exacto de ejecución y pruebas realizadas. Señalar cualquier migración requerida, riesgo de producción o decisión pendiente.

Leer [references/patterns.md](references/patterns.md) cuando se necesiten ejemplos de `OnConflict`, validación, configuración del comando o una lista de revisión detallada.
