---
name: manage-conventional-commits
description: "Crear, revisar y corregir commits Conventional Commits en repositorios Git y GitHub: analizar cambios, separar unidades lógicas, elegir tipo y scope, redactar subject/body/footer, marcar breaking changes, enlazar issues y verificar el historial antes de publicar. Usar cuando el usuario pida preparar, escribir, validar, ejecutar, dividir, reorganizar o mejorar commits; revisar mensajes de commit; relacionar commits con issues o pull requests; o aplicar Conventional Commits en un flujo Git/GitHub."
---

# Manage Conventional Commits

Crear commits pequeños, coherentes y trazables sin incluir cambios ajenos. Respetar primero las reglas del repositorio y usar Conventional Commits como convención predeterminada cuando no exista una más específica.

## Inspeccionar el contexto

1. Leer `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, plantillas y configuración relevante si existen.
2. Ejecutar `git status --short --branch`, revisar `git diff` y `git diff --staged`, y consultar mensajes recientes con `git log`.
3. Identificar archivos modificados por el usuario o por otros agentes y preservarlos. No asumir que todos pertenecen a la tarea.
4. Detectar validaciones apropiadas al alcance: pruebas, lint, compilación o comprobaciones específicas.
5. Consultar GitHub con `gh` o el conector disponible cuando sea necesario verificar issues, pull requests o reglas remotas.

No hacer `git add`, `git commit`, `push`, amend ni reescritura de historial si el usuario solo pide sugerir o revisar un mensaje.

## Formar el mensaje

Usar esta estructura:

```text
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

Elegir el tipo por la intención principal:

- `feat`: nueva capacidad observable
- `fix`: corrección de un defecto
- `docs`: solo documentación
- `style`: formato sin cambiar comportamiento
- `refactor`: cambio interno sin corregir un defecto ni añadir capacidad
- `perf`: mejora de rendimiento
- `test`: pruebas nuevas o corregidas
- `build`: dependencias o sistema de compilación
- `ci`: automatización de integración o despliegue
- `chore`: mantenimiento que no encaja mejor en otro tipo
- `revert`: reversión explícita de un commit

Preferir los tipos ya usados por el repositorio. Elegir un scope breve y estable que represente el componente afectado, no el nombre arbitrario de un archivo. Omitirlo si el cambio cruza componentes o no aporta claridad.

Redactar la descripción en imperativo, minúsculas, sin punto final y con una sola intención. Mantenerla concisa. Explicar en el body el motivo, contexto o comportamiento anterior cuando eso ayude; no repetir el subject ni enumerar archivos.

Marcar incompatibilidades con `!` y un footer:

```text
feat(api)!: require authenticated requests

BREAKING CHANGE: unauthenticated API access is no longer supported
```

Usar footers compatibles con el flujo del repositorio, por ejemplo `Refs: #123` para relacionar o `Closes: #123` solo cuando la integración de ese commit deba cerrar realmente el issue. No inventar identificadores.

## Diseñar commits atómicos

Agrupar cambios por intención, no por extensión de archivo. Separar cambios cuando puedan revisarse, revertirse o explicarse de forma independiente. Mantener juntas la implementación y sus pruebas directas cuando representan la misma unidad de comportamiento.

Antes de preparar cada commit:

1. Proponer el conjunto de archivos o hunks y el mensaje.
2. Usar staging selectivo (`git add <paths>` o `git add -p`) cuando un archivo contenga intenciones distintas.
3. Revisar con `git diff --staged --check` y `git diff --staged`.
4. Confirmar que no haya secretos, artefactos generados accidentales, depuración temporal ni cambios fuera de alcance.
5. Ejecutar las validaciones proporcionales al cambio antes de confirmar.

No vaciar ni reemplazar el staging existente sin autorización. No usar `git add .` o `git add -A` cuando pueda incorporar trabajo ajeno. No usar `--no-verify` salvo petición explícita y explicación del riesgo.

## Crear y verificar

Cuando el usuario autorice crear commits, usar el mensaje revisado y preservar hooks:

```bash
git commit -m "type(scope): description"
```

Para body o footers, preferir varias opciones `-m` o un mecanismo seguro que evite problemas de escape. Después de cada commit, verificar:

```bash
git show --stat --oneline --decorate HEAD
git status --short --branch
```

Confirmar que el commit contiene solo los cambios previstos. No hacer push automáticamente: publicar en GitHub, abrir un pull request o cerrar issues son acciones separadas que requieren que el usuario las haya solicitado.

## Corregir historial

Tratar `commit --amend`, rebase interactivo, squash, fixup y force-push como reescritura de historial. Inspeccionar primero si los commits fueron publicados o compartidos. Explicar el impacto y obtener autorización explícita antes de reescribir historial publicado o ejecutar cualquier push forzado. Preferir `--force-with-lease` a `--force` cuando la reescritura autorizada de una rama remota sea inevitable.

No reescribir la rama por defecto ni commits de otros colaboradores como parte del flujo normal.

## Entregar el resultado

Informar brevemente:

- commits creados o mensajes propuestos;
- archivos o intenciones incluidos en cada commit;
- validaciones ejecutadas y su resultado;
- estado restante del working tree;
- acciones de GitHub realizadas u omitidas.

No afirmar que un commit está en GitHub hasta verificar el push o el estado remoto.
