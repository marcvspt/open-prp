# AGENTS.md — Open PRP

## Contexto del proyecto

Guía obligatoria para agentes que exploren o modifiquen este repositorio. Leer antes de generar código. La configuración y el código actuales son la fuente de verdad; mantener esta guía coherente con ellos.

Open PRP combina finanzas personales y organización diaria. Consulta [README.md](README.md) para el recorrido de uso y la instalación.

### Stack y coherencia tecnológica

Toda solución debe ser coherente con las tecnologías, versiones y APIs usadas por el proyecto; comprobar `package.json`, `astro.config.mjs` y los patrones existentes antes de modificarlo.

| Capa | Implementación actual | Regla |
|---|---|---|
| Framework | Astro 7, `output: "server"` | Priorizar SSR y componentes `.astro`; prerender solo para contenido público independiente de sesión y BD. |
| Interactividad | React 19, `@astrojs/react` | Usar islas solo cuando haga falta interactividad, con `client:load` en el consumidor Astro. |
| Gráficas | Recharts 3 | Preparar datos agregados en servidor y usar tokens existentes para temas claro y oscuro. |
| Estilos | Tailwind CSS 4, `@tailwindcss/vite` | Reutilizar tokens y clases existentes; Astro usa `class`, React `className`. |
| Lenguaje | TypeScript estricto | Sin `any`; tipos de dominio en `src/lib/types/`. Respetar las excepciones existentes de configuración y `db/seed.js` ESM. |
| Autenticación | Clerk, `@clerk/astro`, `@clerk/localizations` | Hooks desde `@clerk/astro/react`; servidor desde `@clerk/astro/server`. |
| Base de datos | Turso/libSQL, `@libsql/client/web` | Reutilizar `getDb()`, SQL parametrizado y repositorios; mantener compatibilidad con Netlify Functions. |
| Despliegue | Netlify, `@astrojs/netlify` | Mantener código de servidor y variables compatibles con el adapter actual. |
| Sitemap | `@astrojs/sitemap` | Mantener `site`, enlaces y rutas públicas coherentes. |

No introducir otra arquitectura, ORM, sistema de estilos o proveedor por conveniencia sin una necesidad de la tarea.

## Antes de editar

- Revisar archivos afectados y diff, respetando cambios previos del usuario. No revertir modificaciones ajenas.
- Leer esta guía y revisar `git status`, los diffs y las instrucciones del propietario. Contrastar el comportamiento con los módulos, las pruebas, `package.json`, `astro.config.mjs` y los workflows afectados. No leer archivos privados de entorno.

### Requisitos del entorno

- **Node.js 26.0.0 o superior**, conforme a `engines.node` en `package.json`. Mantener este requisito sincronizado con el manifiesto.
- **pnpm 12.31.0** según `packageManager` de `package.json`. Ambos workflows toman la versión de ese campo. Conservar `allowBuilds` y las excepciones de Clerk en `pnpm-workspace.yaml`. Usar `pnpm run <nombre>` para scripts.

## Responsabilidades y comandos

- **El usuario ejecuta todos los comandos con `pnpm`**: `pnpm install`, `pnpm add`, `pnpm update`, `pnpm remove`, `pnpm run build`, `pnpm run ...`, `pnpm run dev`, `pnpm run preview`, `pnpm exec` y `pnpm dlx`, entre otros. El agente solo indica el comando exacto, para qué sirve y qué salida necesita recibir.
- El agente tampoco ejecuta instalaciones, builds, servidores, scripts de proyecto, seeds, migraciones ni despliegues mediante comandos equivalentes de Node, Astro, npm, npx, yarn u otras herramientas. No sustituir `pnpm` por otra herramienta para eludir esta regla. Node se gestiona con fnm y puede no estar en el PATH del shell.
- El agente puede explorar archivos, buscar referencias, revisar diffs y editar código/documentación. Debe comunicar qué verificó por inspección y qué queda pendiente de ejecución por el usuario.
- Las pruebas de guardar, editar o eliminar desde modales CRUD las realiza el usuario y comparte el resultado.
- Si hacen falta dependencias o cambios de producción, preparar los archivos del proyecto necesarios y entregar al usuario los comandos; no ejecutarlos. El SQL para actualizar la base de datos de producción se entrega directamente aquí en el chat, en bloques de código SQL listos para copiar, sin generar archivos de migración ni otros archivos separados para entregarlo.

## Organización y manifiesto

- Conservar ESM, versiones, clasificación de dependencias y lockfile. Usar el orden de `orderManifest` de templates-astro, dos espacios y salto final. Ordenar dependencias por nombre con `sort()`. En scripts mantener `dev`, `build`, `preview`, `check`, `test`, `test:site`, `db:seed:dev`, `db:seed:prod`, los auxiliares propios por nombre y `astro` al final.
- Mantener las invocaciones nativas de Astro. Todos los scripts personalizados deben comenzar con `node --env-file=<ruta>` en `package.json`. Usar `scripts/checks/test.env` sin secretos para pruebas, CI y seguridad. Distinguir destinos con sufijos. No pedir rutas al usuario ni pasar secretos. Ubicar utilidades nuevas en `scripts/<ámbito>/` con ESM, rutas relativas al módulo, ayuda y errores claros.

### Estructura e imports

- Mantener `src/assets/` para originales optimizables, `public/` para URLs estables y `src/styles/global.css` para estilos globales. Conservar configuración, manifiesto y lockfile en la raíz.
- Páginas: `src/pages/[locale]/index.astro` para landing; `src/pages/[locale]/app/*` para app; `src/pages/api/*` para API sin prefijo de idioma.
- Layouts: `BaseLayout.astro` controla HTML, head, título, tema y ClientRouter; `AppLayout.astro` y `LandingLayout.astro` lo envuelven. Los layouts nuevos deben envolverlo y reenviar `title`.
- Componentes: `src/components/landing/`, `src/components/app/` y UI compartida en `src/components/ui/`. UI propia de app en `src/components/app/ui/`.
- Lógica de dominio y repositorios: `src/lib/modules/`; tipos: `src/lib/types/`; comportamiento browser: `src/lib/ui/`; traducciones: `src/lib/i18n/`.
- Identidad invariable del producto en `src/lib/site.ts`; URLs externas en `src/lib/links.ts`; menús localizados en `src/lib/navigation.ts`; orden e iconos de características en `src/lib/catalog/landing.ts`. Relacionar el catálogo con los textos por ID estable, nunca por posición.
- Marca visual: `src/assets/logo.svg` contiene el icono y «Open PRP» en trazados, sin fuentes externas. Reutilizar `BrandLogo.astro` en landing, sidebar y login; usa el token primary para ambos temas y el nombre accesible de `SITE_DATA.name`. `src/assets/logo-icon.svg` es la versión independiente del mismo icono. `BaseLayout.astro` lo importa con `?url&no-inline` como favicon: en producción se emite como archivo con hash para renovar su URL al cambiar y evitar reutilizar el favicon antiguo en caché. `public/favicon.svg` conserva una copia idéntica para accesos directos a la ruta anterior; mantenerla sincronizada con el icono, el símbolo del logo completo y `public/favicon.ico` como respaldo.
- Utilidades de API y BD en `src/lib/server/`; los repositorios permanecen en `src/lib/modules/` y son de servidor, salvo utilidades puras compartidas como `card-monthly/carryover.ts`. No importar repositorios, BD ni `astro:env/server` desde islas o scripts browser, tampoco indirectamente.
- Importar tipos desde `@/lib/types/<archivo>.ts`. `types/api.ts` contiene envelopes, paginación y códigos de error; `types/site.ts` contiene contratos de navegación y características. No restaurar `@/types/` ni el barrel `general.ts`.
- **Imports internos siempre con alias `@/` definido en `tsconfig.json` y extensión explícita** (`.ts`, `.tsx`, `.astro`, `.svg`, `.css`). Nunca usar `./` o `../` para importar código interno. Los paquetes conservan sus nombres de paquete.
- Importar el archivo concreto, sin barrels ni resolución implícita de directorios/`index.*`. Las rutas `index.ts` de API son endpoints, no barrels.
- SVGs en `src/assets/`, nombres kebab-case; identificador PascalCase con sufijo `Icon`. En React importar con `.svg?react`.
- Reutilizar componentes, utilidades y estilos compartidos; no duplicar funcionalidades entre secciones.

## Variables de entorno

- Mantener el contrato de `astro.config.mjs` en ambos README y en `.env.example`, única excepción de la raíz a `.env*`. Usar valores ficticios o vacíos en el ejemplo.
- Declarar las variables de la aplicación con `envField` en `astro.config.mjs` y consumirlas desde `astro:env/server` o `astro:env/client` según corresponda. Fuera de Astro se permiten los mecanismos nativos de Node.js para cargar y leer variables. Para aislar credenciales, usar `parseEnv` sobre el archivo indicado sin mezclar `process.env`.
- `NODE_ENV` es obligatorio (`development`, `test` o `production`). Para futuras funciones de desarrollo exigir en servidor `NODE_ENV === "development"` y la bandera `DEV_` correspondiente en `true`. Declarar cada bandera con `envField.boolean` de servidor, acceso `secret` y `default: false`. Actualmente no hay banderas activas.
- Variables declaradas con `envField` en Astro: `TURSO_DB_URL`, `TURSO_DB_TOKEN`, `CLERK_SECRET_KEY` (servidor/secretas) y `PUBLIC_CLERK_PUBLISHABLE_KEY` (cliente/pública). No exponer secretos al cliente ni incluirlos en logs o documentación.
- Consumir secretos desde `astro:env/server` en el cliente Turso y middleware; no usar `import.meta.env` para ellos.

- `astro.config.mjs` lee `SITE_URL` del proceso de build con `getEnv` y valida el campo público opcional de servidor con `validateEnvVariable` de `astro/env/runtime`. Admitir solo un origen HTTP o HTTPS. Definirlo en producción para configurar `site` y activar `@astrojs/sitemap`. Sin origen, las portadas declaran `noindex` y omiten canónicas, `hreflang`, metadatos sociales y JSON-LD. Omitir también el sitemap y sus enlaces.
- Con `SITE_URL`, `BaseLayout.astro` enlaza `/sitemap-index.xml`. `src/pages/robots.txt.ts` prerenderiza `robots.txt` sin sesión, permite rastreo (`Allow: /`) y anuncia el sitemap usando `site`.

## Base de datos y API

### Esquemas y semilla

- Mantener los 14 archivos numerados de [db/schemas](db/schemas) y su [inventario](README.md#schema-dbschemas). Usar `CREATE TABLE IF NOT EXISTS` y `CREATE INDEX IF NOT EXISTS`. Leerlos desde `import.meta.dirname` en orden 01–14 y aplicar cada archivo completo con `executeMultiple`. Detenerse ante errores, ocultar detalles del proveedor y cerrar el cliente en `finally`.
- Reservar al propietario `pnpm run db:seed:dev` y `pnpm run db:seed:prod`. Node carga `.env.development` o `.env.production` incluso con `--help`. Pasar solo el destino `dev` o `prod` a `db/seed.js`. Validarlo con `parseArgs` y rechazar credenciales de Turso del proceso que difieran del archivo comprobado con `parseEnv`. Mantener `--dry-run` sin cliente ni escrituras. Verificar la base por separado. Consultar la [guía de Turso](README.md#base-de-datos).
- Insertar solo categorías y métodos globales ausentes por nombre con `user_id IS NULL` y `type = 'global'`. Conservar datos personales, IDs y secuencias. No introducir reinicios, generación de claves ni migraciones en la semilla.
- Cada cambio de esquema actualiza el SQL final correspondiente en `db/schemas/` y entrega el SQL de migración de producción directamente en el chat para que el usuario lo ejecute, sin crear archivos de migración ni otros archivos separados para entregarlo.

### Repositorios y contratos financieros

- Toda operación de datos debe respetar el scope por `userId`; no confiar en IDs enviados por cliente para autorizar acceso.
- El middleware usa `rate-limiter-flexible` en memoria por instancia, usuario Clerk, método y patrón de ruta de escritura de API. `RATE_LIMIT_POINTS` (5) y `RATE_LIMIT_DURATION` (60 segundos) son enteros positivos de servidor. Responder 429 con `rate-limited` y `Retry-After`. Excluir lecturas y el cálculo automático paralelo de tarjetas.
- Los filtros de Transacciones, Plazos y Despensa usan `category_id=uncategorized` para «Sin categoría» (NULL o cadena vacía). Reservar el valor vacío del filtro para todas las categorías. No enviar el valor especial en formularios CRUD.
- `gifts` corresponde a Transacciones y Plazos, `loan` también a Pagos recurrentes y `hygiene` a Despensa y Transacciones. La semilla omite `electronics`.
- Usar `getDb()` de `src/lib/server/db/client.ts`, `db.execute({ sql, args })` y binds `?`; args tipados `(string | number | boolean | null)[]`. Mantener `nextSeq` existente.
- Cashback no tiene columna `updated_at`: tanto `insertRow` como `applyUpdate` deben recibir `withUpdatedAt: false` en su repositorio.
- Reutilizar `createIdRoutes` y `createIndexRoutes` de `src/lib/server/api-routes.ts` cuando aplique. Rutas custom también usan `withErrorHandling` y `readJsonBody` de `api-helpers.ts`.
- Validar los datos de tarjetas, transacciones y cashback en servidor antes de escribir. Las referencias financieras deben pertenecer al usuario o ser registros globales del sistema. Autorizar los estados de tarjeta también en el repositorio, uniendo tarjeta y estado por propietario.
- Reutilizar helpers de autenticación, respuestas JSON, paginación, booleanos y rangos de fechas. JSON inválido devuelve 400; errores inesperados se registran y devuelven JSON 500.
- Mantener duplicate-check de categorías (409), snapshots mensuales de recurrentes y sincronización tarjeta/método de pago al crear, actualizar o borrar.
- Las categorías generales se crean como `global` con `user_id = NULL` y un nombre interno que identifica su traducción. `clothing` («Ropa» / «Clothing») está disponible en Transacciones y Plazos. `pets` («Mascotas» / «Pets», 🐾) está disponible en Despensa, Transacciones, Plazos y Pagos recurrentes. `seasonings` («Condimentos» / «Seasonings», 🧂) está disponible únicamente en Despensa.
- La categoría general `health` («Salud» / «Health», 🏥) está disponible en Despensa, Transacciones, Eventos y Plazos.
- En Administración de pagos recurrentes, `scheduled_day` es opcional y admite enteros del 1 al 31. Copiarlo al registrar un mes y actualizarlo en los registros del mes actual y posteriores al editarlo en la plantilla, dentro de la misma transacción. Conservar el día de los meses anteriores.
- Al eliminar una plantilla recurrente desde Administración, usar un lote transaccional que quite los registros de meses futuros sin pagar y archive la plantilla mediante `archived_at` si quedan registros mensuales. Conservar los registros hasta el mes actual y los pagados de cualquier mes. Resumen combina las plantillas vigentes con los registros del mes. Historial, Dashboard y el cálculo de tarjetas siguen leyendo los registros conservados. Impedir que la plantilla archivada se edite o genere altas mensuales nuevas.
- Compras: artículos pertenecen a listas (`list_id`); finalizar completa sus artículos y borrar una lista elimina sus artículos. Nombre opcional con fecha/hora localizada como fallback visual.
- En Compras, «Nueva lista» acompaña al título en la pestaña de listas. Con listas activas y productos disponibles, «Desde la despensa» empieza plegado en móvil y permanece visible desde `md`. Tanto SSR como `GET /api/pantry/categories` proporcionan `type` y el nombre original para aplicar `displayCategoryName` también después de cada actualización.
- Estados de tarjeta. `statement_balance` guarda el saldo bruto, `paid_amount` el pago y `currency` la moneda del corte. Conservar la moneda histórica sin confirmar como `NULL`. Un corte abierto con varias monedas requiere resolver los movimientos antes de registrar el pago. Al cerrar un corte, el remanente se registra con la misma moneda y fecha del siguiente corte ajustada al mes mediante `cardStatementPeriod`. Resumen resta el remanente del gasto del corte original si conoce su moneda.
- Plazos: `start_date` es la fecha de compra. En crédito, la primera cuota corresponde al primer corte que incluye esa fecha (compra el día de corte incluida); las siguientes corresponden a meses de corte consecutivos. El día de pago no desplaza el mes del estado de cuenta: corte/pago 7/7 implica pago el mes siguiente. Sin corte de crédito, la primera cuota corresponde al mes de compra. Compartir `installmentFirstMonth`, `installmentRemaining` e `isInstallmentInMonth` de `date.ts` entre Plazos, Tarjetas y Dashboard. La última cuota permanece visible durante su mes con `0/total`; desaparece al siguiente. Las lecturas calculan `remaining_months` al cierre del mes seleccionado (mes actual si no hay filtro) sin escribir en BD; es progreso del calendario, no confirmación de pagos. El campo almacenado no determina la vigencia. `cardStatementPeriod` excluye el corte anterior e incluye el actual, ajustando cortes 29–31 a meses cortos sin solapar periodos.

### Peticiones API desde cliente

- Usar exclusivamente `src/lib/ui/api-client.ts` para JSON: `apiFetch<T>` devuelve el envelope validado, `apiData<T>` devuelve `data` y `fetchList<T>` normaliza arrays simples/paginados. No usar `safeFetch` ni `fetch` directo a endpoints JSON.
- El cliente comprueba HTTP, JSON y `success`; los tipos de dominio son estáticos, no validación de sus campos en runtime. Los errores lanzan `ApiError` (`kind`, `status`, `code`, `params`); mostrar mensajes mediante `apiErrorMessage(error, t)` y `role="alert"`. Nunca convertir errores en `[]`, `false` o `undefined`.
- Los endpoints devuelven `error: ApiErrorCode` y parámetros tipados opcionales. Añadir códigos en `types/api.ts` y mensajes en `t.error.api` de ambos idiomas. No devolver prosa localizada ni mensajes internos de excepciones. `category-exists` usa `{ name }` sin traducir el nombre del usuario; códigos desconocidos muestran un respaldo localizado. Factories usan `notFoundCode` y `validateCreate` y `validateUpdate` reciben cuerpo y usuario y devuelven `ApiErrorCode | null` directamente o mediante una promesa.
- Pasar `AbortSignal` en consultas reemplazables, cancelarlas al cambiar filtros/desmontar y descartar resultados obsoletos. Mantener los datos anteriores ante fallos y limpiar el error al recuperarse. Las cancelaciones no se muestran como errores.
- No reintentar mutaciones automáticamente. Distinguir guardado fallido de guardado exitoso cuyo refetch falló (`t.error.refreshData`). La moneda solo se actualiza localmente tras confirmar el guardado.
- `POST /api/card-monthly/pay` registra el pago y su remanente dentro de una transacción. El servidor comprueba saldo, moneda y propiedad, y devuelve el estado pagado. Tras el guardado, emitir `datachange` para actualizar Tarjetas. Consultar las deudas después de terminar los cálculos.
- Excepción: `src/lib/ui/data-refresh.ts` usa `fetch` para fragmentos HTML SSR; no pasa por el cliente JSON.

## Implementación

### Autenticación y secretos

- `src/middleware.ts` omite la sesión en la raíz y en rutas prerenderizadas. Con `redirectToDefaultLocale: false`, `src/pages/index.astro` redirige a la portada canónica conservando la consulta. Las demás rutas cargan `src/lib/server/request-middleware.ts` dinámicamente. El login usa Clerk sin consultar Turso. Mantener los imports de secretos y repositorios fuera del punto de entrada estático.
- Ante un fallo al resolver la cuenta, servir `[locale]/unavailable.astro` mediante reescritura interna con HTTP 503, `no-store` y `noindex`. Conservar la URL original para el reintento manual. Si se visita directamente la página de error, el reintento lleva al Dashboard.
- `requiresAppSession` compara rutas con y sin barra final. Si falla la resolución del usuario, detener la solicitud antes de renderizar la app (503) o ejecutar la API (500 JSON). El fallo de sincronización opcional del perfil no invalida un usuario ya resuelto.
- Middleware Clerk resuelve el usuario y expone `userId`, `createdAt` y `user` en locals. Sin sesión, protege las rutas app excepto login y redirige al login localizado; las landings son públicas.
- Sincronizar perfil desde Clerk solo si falta email o display_name; evitar una llamada remota en cada request.
- Localización Clerk mediante `getClerkLocalization` y `ClerkLocaleBridge` en `AppLayout` y `login.astro`. Mantener la portada sin esa isla. `UserButton` usa `/es/app/login` al cerrar sesión.

### SSR, datos y navegación

- Mantener siempre una página 404 propia en `src/pages/404.astro`, con diseño de recibo, marca, tema claro y oscuro, textos es/en y enlace al inicio localizado. Conservar HTTP 404, `noindex` y la excepción del middleware para servirla sin sesión ni consultas a Turso.

- **Priorizar Astro SSR en todo lo que sea posible y tenga sentido**: obtener datos y renderizar contenido en servidor cuando no requiera interacción en cliente. Usar islas React solo para el comportamiento dinámico necesario; no convertir una sección completa a React si puede conservar su contenido en Astro SSR.
- Las páginas de app mantienen un shell síncrono y delegan queries a componentes `*Content.astro` por sección para permitir streaming del contenido.
- Ejecutar queries independientes con `Promise.all`; no acumular round-trips de Turso en serie. Leer `Astro.locals.user` para datos del usuario ya consultados por middleware.
- Islas React reciben datos iniciales SSR por props (`initialData={JSON.stringify(...)}`); refetchean al cambiar filtros o tras mutaciones según el patrón existente.
- `src/lib/dashboard/load.ts` carga el Dashboard en modo de solo lectura. Resumen calcula los saldos de tarjetas abiertas con los movimientos del mes. Analíticas reutiliza esos movimientos. En Tarjetas, `POST /api/card-monthly/calculate` guarda los estados mensuales de crédito abiertos y conserva los estados ya pagados.
- Para fallos de `monthchange` en Dashboard, `RefreshStatus` usa el mensaje de `data-month-error` del fragmento SSR visible con el mes cargado. Reservar `refreshData` para actualizaciones tras un guardado.
- El Dashboard reutiliza `TabBarWithMonth` con un selector mensual compartido entre Resumen (predeterminada) y Analíticas (`?tab=analytics`). `DashboardPanels.astro` carga los datos una vez y `monthchange` actualiza ambos paneles mediante el fragmento SSR `[data-module="dashboard"]`. Las métricas de Resumen conservan sus reglas de balance.
- `DashboardBalanceSummary` resalta el balance en un panel que agrupa los importes del mes por moneda. En móvil, el balance ocupa todo el ancho sobre ingresos y gastos. `DashboardContent.astro` muestra los conteos debajo en una franja SSR.
- En Analíticas, el selector compartido indica el mes de las gráficas. Los encabezados de Actividad diaria y Gastos por categoría muestran sus títulos. El destacado muestra el nombre de la categoría de mayor gasto y el tooltip de cada barra muestra el total de su categoría.
- `DashboardAnalytics` es una isla React `client:load` que importa Recharts 3 al activarse la pestaña. Preparar las series en servidor, mantener `ResponsiveContainer`, etiquetas y tooltips localizados y usar los tokens de tema. Resumen y Analíticas agrupan sus importes por moneda y reutilizan `Select` cuando hay varias, con la preferida si tiene datos. Usar los formateadores de `src/lib/format.ts`, con `es-MX` para español y `en-US` para inglés. Mostrar dos decimales y el código de moneda en importes detallados.
- Las gráficas reutilizan el conjunto mensual de `loadDashboardMonth`: transacciones y cashback filtrados por las reglas del balance, cuotas vigentes de `findSummaryByMonth` y recurrentes activos de su mes asignado, incluidos los pendientes. Excluir cargos sintéticos de saldos trasladados para evitar duplicar compras. `CategoryExpensesChart.tsx` usa barras apiladas de gastos por categoría y origen. Agrupar categorías ausentes como «Sin categoría».
- `DailyActivityChart.tsx` usa dos áreas superpuestas con interpolación `monotoneX` y etiquetas de día y mes. `monthly-activity.ts` ubica transacciones y cashback por su fecha registrada. Cada cuota usa el día de compra dentro de su periodo, en el mes previo al corte si la primera cuota pasó al corte siguiente. Ajustar la fecha al último día de meses cortos y al inicio del periodo si queda fuera por ese ajuste. El eje cubre el mes seleccionado y se extiende hasta la primera fecha anterior que corresponda al filtro.
- Los gastos recurrentes de crédito con corte se ubican en el día de corte de su mes asignado. Los demás usan `scheduled_day`, ajustado al último día de meses cortos. `is_paid` y `paid_at` no determinan la posición. Los importes sin día atribuible solo cuentan en los desgloses mensuales.
- `MonthlyMovementCharts.tsx` usa dos pasteles con hasta diez porciones por tipo y moneda. Cuando hay más de diez movimientos de importe positivo, muestra los nueve mayores y reúne todos los restantes en «Otros» como última porción. El tooltip muestra descripción, categoría e importe para cada movimiento individual, y suma y conteo para «Otros». También usa barras horizontales ordenadas por importe para gastos e ingresos por método de pago. En gastos, separar las tarjetas por ID y mostrar el nombre registrado. En ingresos, agrupar tarjetas por crédito, débito y vales, incluido el cashback de la tarjeta asociada. Conservar los demás métodos por nombre.
- El bloque de tarjetas del Dashboard agrupa el total pendiente por moneda y ordena las tarjetas por vencimiento. El saldo de un corte abierto suma cargos, cuotas y recurrentes de gasto pagados, y resta el cashback del corte. Un corte con varias monedas se muestra con un aviso y queda fuera del total. Los estados pagados conservan sus datos y siguen visibles al final. Un mes con solo estados pagados muestra cero pendiente. El enlace a Tarjetas conserva el mes seleccionado.
- Balance del dashboard: gastos con crédito y cashback asociado usan `cardStatementPeriod` del mes seleccionado (corte anterior excluido, actual incluido), consultando también el mes anterior. No sumar snapshots de deuda encima de los gastos. Otros métodos, tarjetas sin corte e ingresos de transacciones usan mes calendario. Las cuotas mantienen su calendario de cortes, los recurrentes su mes asignado y los pagos parciales el descuento del remanente trasladado. El día de pago no desplaza el mes del balance.
- `prefetch: false` en Astro; no añadir prefetch. La configuración actual de Clerk tiene `prefetchUI: true`; es una opción distinta del prefetch de navegación.
- Los scripts module de Astro se ejecutan una vez con ClientRouter. Inicializar listeners ligados a elementos reemplazados en `astro:page-load`; listeners globales sobre `document` se registran una vez. No usar `data-astro-rerun` para scripts con imports.
- Mantener el tema antes del primer paint y en `astro:after-swap`, la barra global `#nav-loading` y el respeto a `prefers-reduced-motion`.
- La landing y la app comparten `MobileHeader.astro`, `MenuHeading.astro` y `mobile-menu.ts`. Por debajo de `lg`, el botón «Menú» abre el panel derecho `.mobile-panel` con fondo inerte, bloqueo de scroll y foco contenido. Cerrar con Escape, botón, overlay o enlace y restaurar el foco. En escritorio mantener la navegación horizontal de la landing y el sidebar izquierdo de la app con `w-64`. Mantener navegación localizada, `aria-current`, placeholder fijo y `transition:persist="user-button"` del avatar de Clerk.

### Idiomas y textos

- Mantener `[locale]/legal.astro` prerenderizada con `noindex`, fuera del sitemap, y las anclas `#terms`, `#privacy` y `#cookies`. Compartir `LegalLinks` entre portada, login, Sidebar, errores y avisos. Una columna sin JS, un main y un H1, resumen, fecha editorial real, responsable, índice y H2 con 5/6/3 H3 en orden es/en. Centralizar fecha, IDs e inventario en `src/lib/legal.ts` y rutas en `getLegalNavigation`. En legal conservar solo los tres fragmentos públicos al cambiar de idioma, sin filtros ni datos privados. Revalidar HTML generado, acceso sin secretos, red y almacenamiento con cada cambio de SDK, rutas, formularios, datos, borrado, dominios, contratos o finalidades. Mantener Clerk limitado al login y AppLayout con recarga al cruzar el límite público. Bloquear usos no exentos hasta una elección válida y permitir rechazo y retirada. Revisar los textos legales es/en al cambiar proveedores, almacenamiento o tratamiento de datos. El contacto público de la instalación se configura en `PRIVACY_CONTACT` de `site.ts`. Mantener desactivada la telemetría del cliente Clerk.

- Locales actuales: `es` y `en`. No añadir idiomas salvo petición. Todos llevan prefijo; `/` redirige a `/es/`.
- Resolver locale SSR con `resolveLocale(Astro.currentLocale)`; props tipadas con `LocaleCode` (salvo el puente intencional `ClerkLocaleBridge`). Generar URLs con `getRelativeLocaleUrl`.
- Todo texto traducible UI vive en `es.ts` y `en.ts`; añadir ambos antes de usarlo. La identidad invariable de marca se comparte desde `site.ts`. Consumir con `t = getLocaleDict(locale)` o `useLocaleDict()`, nunca importar `es` para leer etiquetas en componentes. No añadir un `texts.ts` paralelo.
- Strings dinámicos como funciones del diccionario; strings compartidos en el objeto interno `shared`. Clases, IDs, atributos `data-*` y query params no son textos UI.
- Usar helpers de `form-fields.ts`, `filter-fields.ts` y `general-fields.ts` parametrizados con `t`; no duplicar fields ni etiquetas reutilizables inline.
- Pasar locale a `monthLabel`, `formatDate` y `formatDateTime`. El cambio de idioma conserva ruta, query string y hash salvo en la página legal, que descarta la consulta y limita el fragmento a sus tres secciones. En la landing usar las rutas canónicas `/es/` y `/en/` con barra final.
- Datos de sistema en inglés, minúsculas y kebab-case; datos del usuario se conservan exactamente como los escribió. Display mediante `displayCategoryName` y `displayPaymentMethodName`.

### UI, formularios y accesibilidad

- `MonthSelector` abrevia el mes bajo `sm` y conserva el texto completo para lectores de pantalla y opciones. El balance y las listas de movimientos adaptan las columnas al ancho disponible. Usar `record-table` también en Historial de tarjetas.
- Pasar a `DataTable` el `rowCount` de las filas renderizadas para distinguir un listado vacío. `ResultsPanel` anuncia la carga de tablas filtrables y mantiene las filas anteriores inertes mientras se actualizan. Evitar mostrar un estado vacío junto a un error.

- En el resumen de recurrentes, `recurringCurrencyView` filtra las plantillas y los registros por la misma moneda para los conteos, saldos y tarjetas. Mostrar el mes ya cargado y bloquear las mutaciones si falla la actualización. Reintentar únicamente la lectura.
- En Plazos, `remainingByCurrency` agrupa el restante por moneda y conserva los ceros del último mes. Mostrar el mes de los resultados cargados incluso si falla la siguiente consulta. En Tarjetas, usar `details` para desplegar el desglose del adeudo de un corte abierto en una sola moneda. Las notas con contenido se expanden sin editar.
- Las tablas `.record-table` de Transacciones, Plazos, Cashback, Despensa, Tarjetas, Categorías, Métodos de pago y Pagos recurrentes conservan encabezados y roles de tabla al reorganizar cada registro bajo `md`. Las etiquetas móviles duplicadas se ocultan al lector de pantalla. Mantener el código de moneda junto a cada importe. `FormModal` mantiene la cabecera visible y el cuerpo desplazable. Asociar etiquetas a los botones de selección con `triggerId`.
- La landing agrupa perfiles, enlaces rápidos, recursos y licencia en `Footer.astro`. Usar `getFooterNavigation`, `SITE_LINKS` y textos localizados. Mantener las anclas `#features` y `#faq`. El color del navegador sigue el tema desde el primer render y tras cambiarlo.

- Usar `action-primary`, `action-success` y `action-danger` para acciones sólidas con `--color-on-action` en ambos temas. Conservar los enlaces a `#main-content`, los ajustes de movimiento reducido y el atributo inert del menú móvil cerrado. `ChartData.tsx` muestra tablas desplegables en Analíticas para actividad diaria, categorías y métodos de pago con los mismos datos de cada gráfica. Los pasteles mantienen su lista visible.
- Solo la landing incluye «Apóyame» en el Header: `SupportPopover.astro` usa Popover API nativa en escritorio (capa superior, Escape y clic fuera) y un panel `details`/`summary` dentro del menú móvil, sin depender de Popover API ni de posicionamiento flotante en celular. Ambas variantes comparten `SupportLinks.astro`, con enlaces desde `SITE_LINKS` y textos es/en. `support-popover.ts` posiciona y gestiona el popup de escritorio; `mobile-menu.ts` cierra el panel móvil al cerrar el menú o elegir un enlace. No añadirlo al shell de la app.

- Tarjetas: en Resumen, los meses pagados a tiempo usan borde `border-info` y etiqueta `bg-info-bg text-info-text`; los pagos tardíos conservan el indicador `danger`. Historial usa `info` para la etiqueta de pagado. Reutilizar las variantes claro/oscuro existentes; los bordes de meses pendientes siguen indicando proximidad del vencimiento.
- En Tarjetas, `PageHeader` usa el slot `title-status` para mostrar `LoadingSpinner` junto al título cuando el panel visible de Resumen o Historial tiene `aria-busy="true"`. Mantener los resultados visibles durante la consulta y anunciar la carga en una región de estado localizada.

- **Coherencia de UI entre secciones de la app**: mantener un diseño y comportamiento homogéneos en títulos, botones, filtros, tabs, tablas, tarjetas, formularios, modales y estados de carga, error y vacío. Reutilizar componentes, tokens y patrones existentes para conservar tamaños, espaciados, tipografía, colores, ubicación de acciones y comportamiento responsive. Antes de añadir o modificar una interfaz, revisar las secciones equivalentes y seguir sus convenciones; cualquier diferencia debe responder a una necesidad funcional concreta.
- `CrudModal` compone `CrudField.tsx` (render de campos), `useCrudModal.ts` (carga y guardado) y `crud-form.ts` (defaults, visibilidad y payload). Los tipos viven en `src/lib/types/crud.ts`: `Field` es una unión discriminada, exige opciones para selects y limita `step`/`min` a números. Tipar los arrays de campos antes de serializarlos en SSR.
- La carga de edición muestra estado y errores dentro del modal, cancela peticiones al cerrar/cambiar registro y bloquea guardar hasta cargar los datos. Los números se convierten al enviar con `Number`, validan finitud y mínimo; vacío opcional es `null`, vacío obligatorio es error. Nunca convertir una entrada inválida en cero.

- Reutilizar `Select`, `MultiSelect`, `TabBar`, `TabBarWithMonth`, `MonthSelector`, `PageHeader`, `DataTable`, `CrudModal`, `FormModal`, `ConfirmDelete`, `DeleteHandler` y `ToggleHandler`.
- Estilizar el campo y el desplegable de los `<select>` y los `<input list>` con `<datalist>` usados en búsquedas o filtros. Aplicar los tokens del proyecto a la tipografía, el espaciado, el contraste y los estados de foco y selección. Preferir el control nativo cuando permita aplicar ese diseño en los navegadores objetivo. Para `<select>`, comprobar el soporte de `appearance: base-select` y `::picker(select)` antes de usarlos.
- Si el control nativo no permite estilizar el desplegable como requiere el diseño, crear o reutilizar un componente accesible. Para autocompletar una selección única mientras se escribe, usar un [combobox editable](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Mantener el contrato del campo, incluido si admite texto libre o exige una opción de la lista. Verificar etiqueta accesible, foco visible, navegación y selección con teclado, cierre con Escape y uso con lector de pantalla y en móvil.
- Usar selección única por defecto. Habilitar la selección múltiple cuando se solicite, con `<select multiple>` si cumple el diseño y la interacción o con una [lista de selección múltiple accesible](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/). Si se necesitan ambos modos en un componente personalizado, reutilizar el mismo componente con un modo configurable.
- En `Select`, escribir un prefijo resalta una opción sin cambiar el valor. Repetir la inicial recorre las coincidencias. Enter o Espacio confirma y Escape cierra solo la lista. Al cruzar `lg`, cerrar los desplegables del menú para que no queden visibles fuera del panel.
- Mantener `Select` para el filtro de mes y `MultiSelect` en los filtros existentes de selección múltiple. En esos filtros, tener seleccionadas todas las opciones equivale a no restringir los resultados.
- Cuando se solicite «Seleccionar todo», añadir una acción accesible separada de las opciones. Indicar si abarca los resultados filtrados o la lista completa y aplicarla solo a las opciones habilitadas dentro de ese alcance.
- `MultiSelect` enfoca la lista al abrir, usa `aria-selected` y muestra marcas decorativas. La acción masiva se ubica fuera de la lista y abarca todas sus opciones habilitadas. Los desplegables de selección comparten el cálculo de posición.
- `Preferences.astro` comparte el enlace de idioma (globo y código de destino) y el interruptor claro/oscuro. Usar `compact` a la derecha de «Mi cuenta» en el sidebar, fuera de `data-user-area`, y de «Volver al inicio» en el login. Seguir el sistema hasta que se guarde una elección.
- `CurrencySelect` guarda la moneda global en la cuenta. En las altas de transacciones, cashback, plazos y pagos recurrentes, `createIndexRoutes` usa `usePreferredCurrency` para tomarla de `locals.user`. Omitir la moneda del formulario y del payload CRUD para conservar la original en edición.
- Orden de formulario: fecha → tipo → descripción → montos → método de pago/tarjeta → categoría → específicos. Usar helpers de campos.
- `required: true` muestra asterisco rojo y debe corresponder a `NOT NULL`. Decimales como raw string hasta submit; color picker de ancho completo, sin reset.
- Labels e inputs con `htmlFor`/`id`. Modales con `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Escape y autofocus. `DataTable` requiere `ariaLabel`.
- Por debajo de 420 px, `PageHeader` muestra `t.common.add` junto al título y conserva la etiqueta completa para lectores de pantalla. Las acciones sólidas tienen un alto mínimo de 44 px bajo `sm` o con puntero grueso.
- Disparadores CRUD: `data-create="module"`, `data-edit-{module}="id"`. CTA móvil junto al título, a la derecha.
- No usar `alert()`, `confirm()` ni `prompt()` nativos; errores inline con `role="alert"` y borrado mediante `ConfirmDelete`.
- Tabs con botones, roles APG, `aria-selected`, `aria-controls`, roving tabIndex y teclas ←/→/Home/End; paneles asociados. En móvil, tabs como Select junto al filtro de mes.
- Mantener `focus-visible`, contraste, aria-labels traducidos y `aria-hidden` en iconos decorativos. Renderizar los desplegables personalizados en un portal y adaptarlos al viewport.
- Usar tokens existentes de `global.css` (surface, panel, border, string, primary, success, danger, warning, info y variantes), con soporte claro/oscuro.
- En móvil, filtros de dos en dos, último impar a ancho completo; search y Limpiar al final en líneas propias. Cards de dos en dos, última impar ocupa ambas columnas.
- En el pie de la landing, mantener el nombre completo de la licencia junto al copyright, con el mismo tamaño de texto y un enlace subrayado a `LICENSE` mediante `SITE_LINKS.license`.

### Filtros, tabs y estado en URL

- **Meses permitidos**: validar `month` y `summary_month` con `isAvailableMonth` de `date.ts`, que usa exactamente `getMonthOptions(12, createdAt)`. No aceptar un mes solo por cumplir `YYYY-MM`. El middleware sustituye meses no disponibles de URLs GET de la app mediante redirect 303 con valores predeterminados explícitos (`summary_month=mes actual`, `month=`), conservando los demás filtros; no eliminar simplemente las claves en redirects 302 porque Netlify puede reenviar el query original y provocar un bucle. En solicitudes válidas se omiten los valores predeterminados como siempre. El middleware responde JSON 400 en GET de la API antes de consultar datos; revisa también parámetros repetidos. `useFilteredData` recibe `createdAt`, normaliza meses de URL y rechaza selecciones fuera del rango. `TabBarWithMonth` valida cambios y restaura el selector en `popstate`. Mantener vacíos como opción predeterminada cuando corresponda.
- Cada consumidor de `useFilteredData` declara `keys`, `locale` y defaults opcionales (tipos en `src/lib/types/filters.ts`). El hook restaura y modifica solo sus params, elimina los retirados y conserva params ajenos, hash e `history.state`; los defaults no se escriben en URL. Plazos usa Activo por defecto (`active_only=true`, omitido en URL), Inactivo (`active_only=inactive`) y Ambos (`active_only=false`). El API convierte Inactivo a `inactive_only` del filtro de dominio. El estado compara el último mes de corte con el mes seleccionado o actual: la última cuota sigue activa con `0/x`; pasa a inactiva el mes siguiente. Con mes concreto, Ambos incluye los plazos iniciados hasta ese mes; `findSummaryByMonth` solicita solo los vigentes.
- El hook valida HTTP y el envelope `{ success, data, error }`, cancela peticiones anteriores y descarta respuestas obsoletas, limpia errores al recuperarse y respeta datos iniciales SSR. `searchValue` controla la búsqueda con debounce de 300 ms y limpieza al desmontar; `popstate` restaura filtros y búsqueda.

- URL como fuente de verdad: restaurar filtros, search, tab y página desde query params. Predeterminados no agregan params; al volver al default eliminarlos.
- Cambios de filtros/tabs actualizan UI y URL con history, sin recarga. Combinar filtros con AND y preservar params ajenos. Tab mediante `?tab=`, adoptando hashes legacy solo por compatibilidad.
- `useFilteredData` para componentes `*Filterable`; mostrar su `error` en banner `role="alert"`. Transacciones y administración de Plazos paginan a 50 con `Pagination.tsx`; cambiar/limpiar filtros vuelve a página 1. Sus APIs devuelven `{ data, total, page, pageSize }`. Plazos usa `findPaginated`; resumen y dashboard conservan arrays sin paginar. Si un borrado deja la página fuera de rango, corregirla también al recibir datos SSR.
- `TabBarWithMonth` emite `monthchange` con `detail: { month }`; recurrentes y tarjetas lo escuchan y refetchean. Fuera de history, no permitir la opción de todos los meses.
- Plazos reutiliza `TabBarWithMonth` con `monthTabs={["summary"]}` y `monthParam="summary_month"`: selector solo en resumen, mes actual por defecto y filtros de administración independientes. `InstallmentsSummary` recibe datos SSR y consulta `/api/installments/summary?month=YYYY-MM` al cambiar el mes, con cancelación y errores visibles; al hidratar comprueba también la URL para recuperar cambios realizados antes de registrar sus listeners. `findSummaryByMonth` incluye los plazos cuya vigencia coincide con el mes y calcula cuotas restantes al cierre de ese mes sin modificar la BD.
- Resúmenes usan mes actual por defecto; registros/historial usan últimos 12 meses. Generar opciones desde el alta, máximo últimos 12 meses, más mes siguiente. Reutilizar `lastYearWindow` y helpers de fecha en SSR/API. En Plazos, los rangos de fechas seleccionan calendarios de cuotas que coinciden con la ventana y se combinan con el filtro de estado; no filtran por antigüedad de la compra.
- **Actualización tras mutaciones sin recarga**: `useCrudModal`, `ConfirmDelete` y el handler delegado de toggles emiten `datachange` mediante `notifyDataChange(module)` de `src/lib/ui/data-refresh.ts`. El coordinador actualiza solo la sección visible afectada, según su mapa de dependencias. Registrar allí las dependencias al añadir módulos relacionados.
- Transacciones, cashback y despensa declaran `data-refresh-mode="api"`; `useFilteredData` registra un refetch abortable que conserva filtros y búsqueda. Un cambio en un módulo relacionado usa SSR para renovar también las opciones derivadas. Tras borrar, la paginación se ajusta si la página actual dejó de existir.
- Las demás secciones conservan Astro SSR: se solicita la URL actual con `X-Open-PRP-Refresh: content`. `AppLayout` devuelve solo el slot (sin consultar/renderizar sidebar ni shell), con `Cache-Control: private, no-store` y `Vary: X-Open-PRP-Refresh`. El cliente sustituye únicamente `[data-module]` mediante `swapFunctions.swapBodyElement`, conserva URL/scroll y emite `astro:after-swap` para limpiar las raíces React retiradas. Las islas nuevas se hidratan; no ejecutar de nuevo scripts de la respuesta ni emitir `astro:page-load` para este refresco parcial.
- Usar `LoadingSpinner.tsx` durante las consultas de datos de la app, incluidos filtros, paginación y cambios de mes. El indicador conserva una etiqueta localizada para lectores de pantalla y gira según `prefers-reduced-motion`. `RefreshStatus.astro` lo muestra abajo a la derecha en refrescos coordinados y ofrece reintentar ante fallos. El reintento solo repite la consulta. Cancelar refrescos supersedidos y al navegar. No añadir recargas completas como fallback automático.
- `ToggleHandler.astro` declara configuración en atributos; `toggle-handler.ts` registra un único listener delegado, restaura el checkbox y muestra error si falla la mutación. Los listeners del contenido SSR deben sobrevivir al reemplazo parcial sin duplicarse.
- `FilterSelect` conserva su navegación existente por href.

### Sitemap, robots y RSS

- La landing presenta un ejemplo estático y localizado de balance, categorías y pago de tarjeta en `Hero.astro`, sin datos de usuario ni consultas. Mantener las imágenes sociales de 1200 × 630 de `public/social-{es,en}.png` sincronizadas con el ejemplo y el idioma. `LandingLayout.astro` publica Open Graph, Twitter Cards y JSON-LD de WebSite y WebApplication. `BaseLayout.astro` enlaza `public/site.webmanifest` y el icono Apple. Al modificar la marca actualizar también los PNG de 180, 192 y 512 px.
- Con `SITE_URL`, el sitemap incluye solo `/es` y `/en`. `LandingLayout.astro` emite títulos, descripciones y Open Graph localizados, URL canónica propia y alternates `hreflang` recíprocos. La app y el login se renderizan mediante SSR y declaran `noindex`. Revisar el filtro del sitemap al añadir rutas públicas.
- No incluir datos privados ni URLs dependientes de sesión en sitemap o feeds. `robots.txt` no sustituye la autenticación ni garantiza exclusión de indexación.
- **RSS no está implementado**: no hay dependencia `@astrojs/rss` ni endpoint de feed. Sitemap y RSS son mecanismos distintos. No afirmar que existe un feed ni añadirlo sin una necesidad de la tarea.
- Si se solicita RSS, mantener una implementación coherente con Astro, contenido público, URLs basadas en `site`, localización y políticas de privacidad; indicar al usuario la instalación necesaria y actualizar esta guía y los README.

<a id="entrega-y-validación"></a>

## Pruebas y validación

- Desde la raíz, `pnpm run test` ejecuta `node:test` con `node:assert/strict` sin red, credenciales ni `dist/`. Usar `tests/unit/` para lógica aislada y `tests/integration/` para contratos entre capas y persistencia local. `tests/helpers/register-aliases.mjs` resuelve `@/` desde `../../src/` con `nextResolve`. Mantener el reemplazo del cliente limitado a la prueba de tarjetas con libSQL `:memory:` y cuentas ficticias.
- Actualizar las pruebas al cambiar contratos o comportamiento y las guías al cambiar comandos o estructura. Cada prueba pertenece a un solo comando. Mantener los patrones entre comillas dobles y reservar `tests/site/` para el build reciente.
- En push y pull request, `.github/workflows/ci.yml` ejecuta `pnpm install --frozen-lockfile`, `pnpm run test`, `pnpm run build` con clave pública ficticia de Clerk y `pnpm run test:site` para revisar las portadas, robots y sitemap en `dist/`. Repetir la compilación y la prueba sin `SITE_URL` y con un origen ficticio, manteniendo el mismo entorno en cada par. No usar secretos de producción en CI. `pnpm run check` ejecuta `astro check` y queda comentado en CI hasta validar su compatibilidad con TypeScript 7.
- Compartir `scripts/checks/run.js` entre GitHub Actions y los comandos locales del propietario. `pnpm run ci` ejecuta la secuencia anterior. `pnpm run security` comprueba Docker y ejecuta `pnpm audit --audit-level high`, Bearer y TruffleHog. `.github/workflows/security.yml` distribuye los argumentos `audit`, `bearer` y `trufflehog` en paralelo. Mantener el escaneo de commits sin red ni verificación y mostrar solo detector, archivo y commit de cada hallazgo. En local usar la referencia de seguimiento como base cuando sea un antecesor distinto de HEAD.

- Revisar la [matriz de cambios](CONTRIBUTING.md#qué-comprobar-según-el-cambio). Para la semilla inyectar un cliente simulado y probar la repetición en memoria. Usar archivos temporales ficticios y `tests/fixtures/` para datos reutilizables. No cargar `.env.test` en las suites actuales. Mantener `*.test.ts` en unit e integración y `*.test.mjs` en site.
- Mantener Node 26 en ambos workflows y comprobar su selección en Netlify. Revisar `git diff --check`, rutas, anclas, comandos y ejemplos. Comunicar las comprobaciones estáticas por separado.

## Documentación y entrega

### Mantenimiento de documentación

- **Actualizar siempre este `AGENTS.md` en la misma tarea cuando haya cambios importantes**: funcionalidades, componentes relevantes, arquitectura, rutas, datos, dependencias, autenticación, despliegue o convenciones. Describir el comportamiento final y eliminar instrucciones obsoletas o contradictorias.
- La documentación de producto y técnica está unificada en `README.md` (fuente principal en español) y `README.en.md` (traducción inglesa). Actualizar primero el README español y después el inglés cuando el cambio afecte su contenido. Mantener enlaces e índice técnico coherentes; la [matriz legal](docs/legal.md) es la excepción técnica para fuentes, decisiones pendientes y evidencias. No duplicar los avisos públicos.
- No documentar funciones previstas como si ya existieran. Distinguir implementación actual y trabajo pendiente, especialmente en sitemap, RSS y mutaciones CRUD.

### Contribuciones y mensajes de commit

- Seguir [CONTRIBUTING.md](CONTRIBUTING.md) para preparar contribuciones y redactar mensajes de commit; esa guía define el formato, los prefijos y la separación de cambios independientes.
- Al entregar cambios, incluir siempre una recomendación de mensaje de commit para los cambios de la tarea. Si se solicita cubrir todos los cambios pendientes, revisar `git status`, los diffs preparados y sin preparar y los archivos nuevos no ignorados antes de redactarla.
- Recomendar un mensaje no autoriza realizar el commit ni publicar cambios.

- Explicar qué cambió y cualquier limitación real. Para validaciones de ejecución, dar al usuario el comando exacto y esperar su salida para corregir errores.
- No afirmar que un build, instalación, prueba CRUD o despliegue pasó si el usuario no proporcionó el resultado.
