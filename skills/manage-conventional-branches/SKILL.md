---
name: manage-conventional-branches
description: "Gestionar ramas convencionales en repositorios Git y GitHub: proponer y validar nombres, crear ramas desde una base actualizada, publicarlas con upstream, renombrarlas, relacionarlas con issues o pull requests y eliminarlas de forma segura. Usar cuando el usuario pida crear, nombrar, publicar, cambiar, sincronizar, listar o limpiar branches, o aplicar una convención de nombres a ramas Git/GitHub."
---

# Manage Conventional Branches

Aplicar una convención predecible sin asumir reglas que el repositorio ya haya definido. Inspeccionar primero las instrucciones locales, la configuración Git y los nombres de ramas existentes.

## Determinar el nombre

Preferir la convención del repositorio. Si no existe, usar:

```text
<tipo>/<referencia-opcional>-<descripcion>
```

Elegir `tipo` según la intención:

- `feat`: funcionalidad nueva
- `fix`: corrección de un defecto
- `hotfix`: corrección urgente orientada a producción
- `docs`: documentación únicamente
- `refactor`: cambio interno sin nueva funcionalidad ni corrección observable
- `test`: pruebas
- `chore`: mantenimiento, dependencias o tooling
- `ci`: integración o despliegue continuo
- `perf`: rendimiento
- `build`: sistema de compilación o empaquetado
- `release`: preparación de una versión

Formar la descripción en `kebab-case`, minúsculas, breve y específica. Evitar espacios, tildes, guiones repetidos, puntos finales y palabras vagas como `changes`, `updates` o `misc`. Conservar la referencia del issue cuando aporte trazabilidad; ejemplos: `feat/123-add-user-search`, `fix/APP-42-session-timeout`.

No inventar un issue. Si falta información no crítica, inferir el tipo y el slug a partir de la tarea y mostrar el nombre antes de mutar el repositorio.

## Inspeccionar antes de actuar

1. Leer `AGENTS.md`, `CONTRIBUTING.md`, `README.md` y plantillas relevantes si existen.
2. Ejecutar `git status --short --branch`, `git remote -v` y `git branch --all`.
3. Identificar la rama base por las instrucciones del repositorio, el remote HEAD o GitHub. No asumir siempre `main`.
4. Comprobar si el nombre local o remoto ya existe.
5. Preservar cambios sin confirmar. No cambiar de rama si Git indica que se sobrescribirían archivos.

Usar `gh` para consultar GitHub cuando esté disponible y autenticado. Si no lo está, continuar con Git local/remotes cuando baste y explicar la limitación.

## Crear y publicar

Actualizar referencias con `git fetch --prune` cuando el acceso remoto esté autorizado. Crear desde la base solicitada o detectada:

```bash
git switch <base>
git pull --ff-only
git switch -c <tipo>/<slug>
git push -u origin <tipo>/<slug>
```

No ejecutar `pull` si hay cambios locales que vuelvan ambigua la integración. No usar `--force`, `reset --hard` ni reescribir historial como parte del flujo normal.

Cuando la tarea provenga de un issue de GitHub, consultar primero el issue y conservar su identificador en el nombre si coincide con la convención. Crear un pull request solamente si el usuario lo pide; no confundir publicar una rama con abrir un PR.

## Renombrar

Verificar colisiones y si existe un PR abierto asociado. Renombrar la rama actual y publicar el nuevo nombre:

```bash
git branch -m <nuevo-nombre>
git push -u origin <nuevo-nombre>
```

Tratar la eliminación del nombre remoto anterior como una acción separada y pedir confirmación explícita:

```bash
git push origin --delete <nombre-anterior>
```

Advertir que colaboradores y automatizaciones pueden seguir apuntando al nombre anterior. Comprobar el estado del PR en GitHub después del cambio.

## Eliminar y limpiar

Nunca eliminar la rama actual, la rama por defecto, una rama protegida o una rama con trabajo no integrado. Antes de borrar:

1. Comprobar el estado del PR y la protección de rama en GitHub.
2. Verificar la integración con `git branch --merged <base>` o evidencia equivalente.
3. Mostrar exactamente la rama local y/o remota que se eliminará.
4. Obtener confirmación explícita para toda eliminación remota o eliminación local forzada.

Preferir `git branch -d <rama>` para la eliminación local segura. Usar `git branch -D` solo si el usuario comprende que hay commits no integrados y lo autoriza expresamente.

## Entregar el resultado

Informar de forma breve:

- nombre final y rama base;
- rama local actual;
- estado del upstream y URL de GitHub si existe;
- acciones omitidas, conflictos o riesgos pendientes.

No afirmar que la rama existe en GitHub hasta verificar el push o consultarla mediante GitHub.
