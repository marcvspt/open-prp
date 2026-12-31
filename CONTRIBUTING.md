# Guía de contribución

Gracias por contribuir a Open PRP, la aplicación de finanzas personales y organización diaria. Esta guía describe cómo preparar tus cambios y escribir mensajes de commit consistentes.

## Preparar una contribución

1. Consulta [Desarrollo local](README.md#desarrollo-local) para configurar el proyecto, [package.json](package.json) para los requisitos de Node.js y scripts disponibles y [AGENTS.md](AGENTS.md) para conocer sus convenciones técnicas.
2. Si colaboras desde un fork, crea una rama para tu cambio y mantén cada contribución enfocada en un objetivo.
3. Implementa el cambio siguiendo la estructura, los componentes y los estilos existentes.

## Entorno y dependencias

Usa la versión de pnpm de `packageManager` y conserva `pnpm-lock.yaml` y `pnpm-workspace.yaml` coherentes con las dependencias. No edites salidas generadas en `dist/`, `.astro/`, `.netlify/` ni dependencias en `node_modules/`. Solo se versiona [`.env.example`](.env.example) con valores ficticios o vacíos. No incluyas archivos de entorno privados, credenciales ni datos personales en commits, capturas o registros.

Cuando trabajes con un agente, el propietario ejecuta las instalaciones y los comandos del proyecto; el agente prepara los cambios e indica los comandos necesarios, según [AGENTS.md](AGENTS.md). Indica siempre qué comprobaste y qué quedó pendiente. Consulta [Verificación](README.md#verificación) para el alcance de cada comando. `pnpm run check` ejecuta `astro check` por separado y sigue comentado en CI por compatibilidad pendiente con TypeScript 7.

Configura [las variables de entorno](README.md#variables-de-entorno) para desarrollo. Los comandos de [inicialización de Turso](README.md#base-de-datos) ya seleccionan su archivo. No pases rutas adicionales ni inicialices una base real para comprobar cambios.

## Convenciones del proyecto

- Actualiza los casos afectados en `tests/unit/` para lógica aislada, `tests/integration/` para integración local o `tests/site/` para el contenido compilado. Usa `tests/helpers/` para soporte compartido.
- Mantén Astro SSR, islas React para la interacción, Tailwind CSS 4, Clerk y Turso/libSQL, con compatibilidad con el adaptador Netlify. Las landings públicas están prerenderizadas; la app y el login usan SSR.
- Organiza páginas en `src/pages/[locale]/`, endpoints sin prefijo de idioma en `src/pages/api/`, repositorios en `src/lib/modules/` y tipos de dominio en `src/lib/types/`. Los imports internos usan `@/` y extensión explícita.
- Mantén los textos traducibles en los diccionarios `es.ts` y `en.ts` de `src/lib/i18n/`. La marca se comparte desde `site.ts`, los enlaces desde `links.ts`, los menús desde `navigation.ts` y las características desde `catalog/landing.ts`, vinculadas por ID. Actualiza ambos idiomas y conserva ruta, query string y hash al cambiar de locale. No traduzcas los datos escritos por el usuario.
- Toda operación de datos debe respetar el usuario autenticado. Usa SQL parametrizado y los repositorios existentes; no autorices el acceso basándote únicamente en IDs enviados desde el cliente.
- Usa `src/lib/ui/api-client.ts` para peticiones JSON. El contrato de error usa `error: ApiErrorCode` y `params` opcionales, con mensajes en ambos diccionarios y contratos en `src/lib/types/api.ts`. Las utilidades de API y BD viven en `src/lib/server/` y consumen secretos con `astro:env/server`; no las importes desde cliente. Los fragmentos HTML SSR usan el coordinador de `src/lib/ui/data-refresh.ts`. No ocultes errores como listas vacías ni repitas mutaciones automáticamente.
- Reutiliza los formularios, modales, filtros, tablas y tokens de los temas claro y oscuro. Mantén filtros, pestañas, búsqueda y paginación en la URL y la actualización de la sección afectada tras guardar o eliminar.
- Si cambias la base de datos, actualiza el esquema correspondiente en `db/schemas/` y entrega el SQL de migración para producción directamente en el chat, sin archivos de migración. El propietario ejecuta seeds y migraciones; no uses datos ni credenciales de producción para preparar una contribución.

## Qué comprobar según el cambio

Para cambios de código, pruebas o configuración, ejecuta `pnpm run ci` desde la raíz. Si solo cambia el contenido publicado, basta con `pnpm run build` y `pnpm run test:site`. Para cambios visuales o de contenido, revisa también `pnpm run preview` en móvil y escritorio, incluida la navegación por teclado. Los cambios únicamente de documentación no requieren compilación.

Después del commit y antes del push, inicia Docker con contenedores Linux y ejecuta `pnpm run security` para incluir los commits nuevos en el análisis de secretos.

Usa cuentas y registros ficticios. Cuando trabajes con un agente, el propietario realiza las pruebas CRUD desde los modales y comparte el resultado.

| Cambio | Comprobación | Evidencia esperada |
|---|---|---|
| Cálculos financieros | Cortes 29–31, febrero, última cuota y pago parcial | Importes esperados y obtenidos por mes, sin duplicar deuda ni pagos |
| Monedas | Cambiar la preferencia, crear y editar registros anteriores | Alta con la nueva moneda, edición con la original y totales separados |
| Esquemas y semilla | Aplicar dos veces en memoria, simular errores y validar ambos destinos con archivos ficticios | Mismos IDs, secuencias y datos personales, sin duplicados ni conexiones remotas |
| Endpoints y sesión | Probar sin sesión, con dos usuarios, JSON inválido y límite de escritura | Estados HTTP, códigos de error, aislamiento y `Retry-After` en 429 |
| Filtros y navegación | Combinar mes, búsqueda, pestaña y página. Volver atrás y borrar el último registro de una página | URL reproducible, parámetros ajenos conservados y paginación válida |
| CRUD | Crear, editar, cancelar y borrar. Simular fallos de carga, guardado y refresco | Persistencia al recargar, mensajes distintos y sección actualizada sin repetir escrituras |
| Idiomas | Cambiar entre español e inglés con filtros activos | Ruta equivalente, textos y formatos localizados, datos del usuario intactos |
| Interfaz móvil y escritorio | Revisar ambos temas, teclado, foco, Escape y estados de carga, error y vacío | Capturas sin datos sensibles y recorrido de teclado |
| Sitio y PWA | Repetir build y `pnpm run test:site` con y sin `SITE_URL`. Revisar manifiesto e iconos | Resultados de ambas variantes, portadas, robots y sitemap cuando corresponda. No hay service worker ni RSS |

## Documentación

Actualiza primero [README.md](README.md) y después [README.en.md](README.en.md) si cambia el uso, la configuración, los ejemplos, los comandos o la estructura. Conserva enlaces y anclas. Sincroniza [`.env.example`](.env.example) con el esquema de Astro si cambian variables y los dos diccionarios si cambian textos. Revisa [AGENTS.md](AGENTS.md) al modificar funcionalidades, arquitectura, datos, autenticación o convenciones y esta guía cuando cambie el flujo de contribución.

## Mensajes de commit

Usa un prefijo con inicial mayúscula, seguido de dos puntos, un espacio y una descripción breve en español sin punto final.

```text
Prefijo: descripción del cambio
```

Conservamos `Fix:` para corregir errores y `Feature:` para añadir funcionalidad. Usa los siguientes prefijos según el propósito principal del cambio.

| Prefijo | Cuándo usarlo | Ejemplo |
| --- | --- | --- |
| `Fix:` | Corregir un error de comportamiento o presentación. | `Fix: corrige el cálculo del saldo pendiente` |
| `Feature:` | Añadir una funcionalidad. | `Feature: agrega un filtro de transacciones` |
| `Refactor:` | Reorganizar código sin cambiar su comportamiento. | `Refactor: simplifica los repositorios de tarjetas` |
| `Style:` | Ajustar el formato del código, como espacios o indentación. | `Style: unifica la indentación de componentes` |
| `UI:` | Modificar el diseño o la presentación visual. | `UI: ajusta el espaciado del encabezado` |
| `Docs:` | Añadir o actualizar documentación. | `Docs: agrega la guía de contribución` |
| `Test:` | Añadir o modificar pruebas. | `Test: cubre los pagos parciales de tarjetas` |
| `Perf:` | Mejorar el rendimiento. | `Perf: reduce el tamaño de las imágenes` |
| `Build:` | Modificar dependencias o configuración de compilación. | `Build: actualiza las dependencias de Astro` |
| `CI:` | Modificar automatizaciones de integración o despliegue. | `CI: agrega la validación de producción` |
| `Chore:` | Realizar mantenimiento que no encaje en los anteriores. | `Chore: actualiza los archivos ignorados` |
| `Revert:` | Deshacer un cambio anterior. | `Revert: revierte el cambio del menú` |

Puedes indicar el área entre paréntesis cuando ayude a identificar el cambio.

```text
Feature(transactions): agrega un filtro por moneda
Fix(cards): corrige el saldo de pagos parciales
Docs(readme): actualiza los requisitos de Node
```

- Escribe descripciones concretas, como «corrige la validación del correo», en lugar de «varios cambios».
- Usa verbos como «agrega», «corrige», «actualiza» o «elimina» y evita el punto final en el título.
- Usa `Style:` para formato del código y `UI:` para cambios visuales. Si corriges un defecto visual, usa `Fix:`.
- Separa cambios independientes en commits distintos. Si un cambio necesita varios archivos, pueden formar parte del mismo commit.
- Para explicar una decisión o un cambio incompatible, añade detalles en el cuerpo del commit después de una línea en blanco.

Estos prefijos son la convención del proyecto. Mantén `Fix:` y `Feature:` en lugar de alternarlos con `fix:` y `feat:`.

## Revisión legal

- [ ] Si cambian proveedores, SDK, campos, cookies, sesión, almacenamiento, bajas, logs, dominios o transferencias, actualizar la [matriz](docs/legal.md), los avisos es/en, la fecha editorial y ambos README.
- [ ] Verificar finalidad, obligatoriedad, destinatarios, base y plazo por dato. Separar información, contrato y consentimiento. Bloquear usos no exentos antes de aceptar y probar rechazo, cierre, recarga y retirada.
- [ ] Revisar portada, login, app y errores, los tres enlaces en orden, idioma y fragmentos, acceso sin sesión ni JS, teclado, 320 px, escritorio y ambos temas. No mover los controles de cuenta.
- [ ] Ejecutar como propietario `pnpm run ci` y `pnpm run check`. Comprobar red, cookies, persistencia, almacenamiento bloqueado, sesión y borrado en entorno aislado. Informar diferencias con producción y omitir datos privados, valores de cookies y URL completas de las evidencias.

## Entrega

- [ ] Revisa `git status`, `git diff`, `git diff --cached`, los archivos nuevos y `git diff --check`.
- [ ] Indica qué ejecutaste, los resultados y las comprobaciones pendientes.
- [ ] Abre un pull request que explique qué cambia, por qué y cómo lo verificaste. Incluye capturas si modificas la interfaz y enlaza el issue relacionado cuando exista.
