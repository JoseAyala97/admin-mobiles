---
name: apply-clean-architecture
description: "Diseñar, implementar, revisar o refactorizar funcionalidades con Clean Architecture en backends Go y frontends TypeScript/React. Usar al crear módulos, casos de uso, entidades, puertos, repositorios, handlers HTTP, clientes API, hooks o componentes; al decidir ubicación y dirección de dependencias; al desacoplar dominio de PostgreSQL, net/http, React o fetch; y al auditar violaciones arquitectónicas y cobertura de pruebas en aplicaciones full stack."
---

# Apply Clean Architecture

Preservar reglas de negocio independientes de frameworks y detalles externos. Adaptar la profundidad de las capas al tamaño real de la feature; no crear abstracciones sin una dependencia sustituible, una frontera relevante o una necesidad de prueba.

## Inspeccionar antes de cambiar

1. Leer `AGENTS.md`, `README.md`, convenciones y configuración del proyecto.
2. Identificar módulos, límites existentes, flujo de datos, pruebas y composición de dependencias.
3. Respetar la arquitectura local cuando ya cumple la regla de dependencias.
4. Proponer el cambio mínimo que deje cada responsabilidad en una sola capa.

Para backend Go, leer [backend-go.md](references/backend-go.md). Para frontend TypeScript/React, leer [frontend-typescript.md](references/frontend-typescript.md). Leer ambos al implementar un flujo vertical completo.

## Aplicar la regla de dependencias

Hacer que las dependencias de código apunten hacia las políticas internas:

```text
presentation/infrastructure -> application -> domain
```

- Mantener `domain` libre de HTTP, SQL, drivers, variables de entorno, React y formatos de transporte.
- Definir casos de uso y puertos en `application`; expresar capacidades necesarias, no APIs del proveedor.
- Implementar detalles externos en `infrastructure` o `presentation`.
- Conectar implementaciones concretas únicamente en el composition root.
- Evitar imports circulares, singletons mutables y acceso global a infraestructura.

No exigir que toda operación tenga una interfaz. Crear puertos en el lado consumidor cuando separen una frontera externa o permitan sustituir un detalle real. Preferir tipos y funciones simples para lógica local.

## Implementar por flujo vertical

1. Modelar invariantes y vocabulario del dominio.
2. Definir la entrada, salida, errores y puertos del caso de uso.
3. Probar el caso de uso con dobles pequeños y explícitos.
4. Implementar adaptadores de persistencia, transporte o API.
5. Componer dependencias en el borde de la aplicación.
6. Añadir pruebas del adaptador para contratos que los unit tests no cubren.
7. Ejecutar format, tests, análisis estático, lint y build disponibles.

Mantener los DTO de HTTP/API fuera del dominio. Mapearlos explícitamente en el borde. Tratar errores de dominio/aplicación como valores semánticos y traducirlos a códigos HTTP, mensajes de UI o telemetría solamente en adaptadores.

## Revisar una implementación

Buscar evidencia concreta de:

- reglas de negocio dentro de handlers, componentes, consultas SQL o clientes HTTP;
- capas internas importando frameworks o implementaciones externas;
- interfaces gigantes definidas por el proveedor en vez del consumidor;
- modelos compartidos entre base de datos, dominio y JSON por conveniencia;
- componentes React que mezclan obtención de datos, estado de flujo y presentación extensa;
- casos de uso acoplados a `fetch`, almacenamiento del navegador o variables de entorno;
- tests que requieren red, reloj o base de datos para validar reglas puras.

Reportar primero los hallazgos por severidad con archivo y línea. Distinguir una violación real de una preferencia estética. Si se solicita implementar, corregir y verificar; si solo se solicita revisar, no modificar archivos.

## Entregar

Resumir:

- límites y flujo de dependencias resultantes;
- archivos principales creados o cambiados;
- decisiones y abstracciones deliberadamente omitidas;
- pruebas y validaciones ejecutadas;
- riesgos o trabajo pendiente verificable.
