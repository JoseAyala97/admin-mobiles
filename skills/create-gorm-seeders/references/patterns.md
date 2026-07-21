# Patrones para seeders GORM

## Seleccionar la política

| Necesidad | Política |
| --- | --- |
| Crear solo registros ausentes | `OnConflict{DoNothing: true}` |
| Mantener un catálogo administrado | `OnConflict{DoUpdates: clause.AssignmentColumns(...)}` |
| Detectar divergencia sin modificar | Consultar por clave natural, comparar y reportar error |
| Reconciliar un dataset completo | Exigir modo explícito, alcance acotado y confirmación |

Declarar siempre las columnas de conflicto. La base de datos debe tener la restricción única equivalente.

```go
err := tx.Clauses(clause.OnConflict{
	Columns: []clause.Column{{Name: "code"}},
	DoUpdates: clause.AssignmentColumns([]string{
		"display_name",
		"updated_at",
	}),
}).CreateInBatches(&rows, batchSize).Error
```

No incluir en `AssignmentColumns` campos operativos, propietarios, saldos, contraseñas o marcas creadas por usuarios.

## Fuente declarativa

Preferir una estructura de entrada distinta del modelo persistente:

```go
type BranchInput struct {
	Code string `json:"code"`
	Name string `json:"name"`
}
```

Decodificar con rechazo de campos desconocidos cuando el formato lo soporte, validar todo el archivo y después mapear a modelos GORM. Así, un typo no se convierte en una carga parcial silenciosa.

La ruta debe llegar por flag o configuración, por ejemplo `--file`, `--profile` y `--batch-size`. No inferir producción a partir de rutas locales ni mantener credenciales dentro del dataset.

## Comando

El comando debe:

1. Cargar configuración con el mecanismo existente.
2. Crear la conexión GORM con el driver ya elegido por el proyecto.
3. Aplicar un timeout o responder a señales mediante `signal.NotifyContext`.
4. Cargar y validar el dataset.
5. Mostrar el plan en `dry-run` sin persistir.
6. Ejecutar seeders en orden y dentro de transacciones acotadas.
7. Imprimir un resumen estructurado y cerrar recursos.

Evitar que el arranque normal de la API ejecute seeders implícitamente. Si el producto requiere bootstrap automático, protegerlo con configuración explícita y mantener las mismas garantías de idempotencia.

## Relaciones

Sembrar primero las entidades padre. Consultar sus IDs por claves naturales dentro de la misma transacción y construir las filas hijas con los IDs obtenidos. No asumir secuencias ni posiciones del fixture.

Para muchas referencias, consultar todos los padres necesarios en una sola operación y crear un mapa `clave -> ID`. Fallar antes de escribir si falta alguna referencia.

## Validación mínima

- Campos obligatorios sin espacios vacíos.
- Claves naturales únicas dentro del archivo.
- Valores enum conocidos.
- Referencias existentes o incluidas en el lote.
- Fechas, monedas y zonas horarias sin conversiones ambiguas.
- Cantidad máxima razonable o confirmación para volúmenes altos.
- Ausencia de secretos y datos personales no autorizados.

## Checklist de revisión

- ¿La segunda ejecución produce cero duplicados?
- ¿Existe una restricción única real para cada clave de conflicto?
- ¿Solo se actualizan columnas administradas por el seeder?
- ¿Un error revierte la unidad lógica completa?
- ¿Los datos provienen de una fuente configurable y validada?
- ¿El comando evita ejecutarse accidentalmente en producción?
- ¿Los logs omiten secretos y datos sensibles?
- ¿Las pruebas usan el mismo motor SQL que producción para las rutas críticas?
- ¿La documentación de ejecución coincide con los flags reales?
