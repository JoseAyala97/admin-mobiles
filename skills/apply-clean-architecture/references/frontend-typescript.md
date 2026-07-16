# Frontend TypeScript y React

## Estructura preferida

Organizar por feature y mantener el shell compartido pequeño:

```text
src/app/                              bootstrap, providers y routing
src/features/<feature>/domain/        tipos e invariantes puras
src/features/<feature>/application/   casos de uso y puertos
src/features/<feature>/infrastructure/ adaptadores HTTP/storage
src/features/<feature>/presentation/  componentes, hooks y view models
src/shared/                            piezas realmente compartidas
```

En una aplicación pequeña, permitir menos carpetas físicas mientras las fronteras sigan claras. Extraer una capa cuando exista lógica o una dependencia que justificaría probarla o sustituirla de forma aislada.

## Responsabilidades

### Domain y application

- Mantener funciones, entidades y value objects sin imports de React, DOM, `fetch` o Vite.
- Modelar estados finitos con uniones discriminadas cuando eviten combinaciones inválidas.
- Definir puertos pequeños para API, almacenamiento, reloj u otras capacidades externas.
- Hacer que casos de uso reciban dependencias; no leer `import.meta.env` directamente.
- Diferenciar modelos de dominio de DTO remotos cuando sus formas o ciclos de cambio difieran.

Ejemplo:

```ts
export interface PhoneGateway {
  list(filter: PhoneFilter, signal?: AbortSignal): Promise<PhonePage>
}

export const listPhones = (gateway: PhoneGateway) =>
  (filter: PhoneFilter, signal?: AbortSignal) => gateway.list(filter, signal)
```

No introducir clases por defecto; usar funciones y objetos cuando expresen mejor el comportamiento.

### Infrastructure

- Encapsular `fetch`, URL base, headers, autenticación, serialización y mapping.
- Comprobar `response.ok` y validar respuestas no confiables en el borde cuando el riesgo lo amerite.
- Aceptar `AbortSignal` para operaciones cancelables.
- Traducir fallos de red y códigos HTTP a errores que application/presentation puedan manejar sin conocer `Response`.

### Presentation

- Dejar en componentes el render, eventos y estado estrictamente visual.
- Mover coordinación reutilizable de casos de uso a hooks/controladores; mantenerlos dependientes de puertos, no de detalles HTTP.
- Representar explícitamente idle/loading/success/empty/error cuando el flujo lo necesite.
- Evitar que un componente grande sea simultáneamente página, formulario, cliente API y mapper.
- Mantener accesibilidad: etiquetas, nombres accesibles, foco, teclado y feedback de errores.
- Cancelar o ignorar solicitudes obsoletas; evitar actualizaciones después del unmount y carreras en búsquedas.

## Composición

Construir adaptadores concretos en `app` o en el entry point y pasarlos mediante props, contexto o factories. No usar un contenedor de DI si React y funciones simples bastan.

## Pruebas y verificación

- Domain/application: tests rápidos sin DOM ni red.
- Infrastructure: mock de frontera HTTP o servidor controlado para mapping y errores.
- Presentation: probar comportamiento observable y accesibilidad, no detalles internos.
- E2E: reservar para flujos críticos integrados.

Ejecutar según disponibilidad:

```text
npm run lint
npm run build
npm test, si existe
```

Revisar que domain/application no importen React ni adaptadores, que el cliente API no filtre DTOs accidentalmente al dominio y que la UI distinga errores recuperables de estados vacíos.
