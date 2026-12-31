# Open PRP

[English](README.en.md) · [Licencia GPL-3.0-only](LICENSE)

**Personal Resource Planning** — tu app de finanzas personales y organización diaria, en un solo lugar.

<a id="qué-puedes-hacer-con-open-prp"></a>

## Qué puedes hacer

| Sección | Para qué sirve |
|---|---|
| **Dashboard** | Resumen del mes: ingresos, gastos, saldo, deudas de tarjetas, cuotas a plazos y pagos recurrentes. Todo en una sola pantalla. |
| **Transacciones** | Registra tus ingresos y gastos con categoría, moneda y método de pago. Búscalos y fíltralos por mes, tipo o categoría. |
| **Tarjetas** | Lleva el control de tus tarjetas de crédito: límite, corte, fecha de pago y deuda calculada automáticamente por mes. Marca tus pagos para no perderte. |
| **Plazos / Cuotas** | Compras a plazos con seguimiento de cuotas transcurridas y restantes según el calendario. |
| **Pagos recurrentes** | Suscripciones y servicios fijos (Netflix, luz, internet…). Agrégalos al mes y márcalos como pagados. Al eliminar un recurrente desde Administración se conservan los registros agregados hasta el mes actual y todos los pagos marcados como pagados. |
| **Cashback** | Registra los reembolsos que te devuelven tus tarjetas. |
| **Lista de compras** | Crea listas, agrega artículos desde tu despensa o a mano, marca lo que ya compraste y finaliza la lista. En móvil, toca «Desde la despensa» para ver los productos por categoría y elegir a qué lista agregarlos. |
| **Despensa** | Inventario de tu despensa con categorías propias para saber qué tienes y qué falta. |
| **Tareas** | Tus pendientes con prioridad, categoría y fecha de vencimiento. |
| **Eventos** | Planifica eventos con fechas, ubicación y categoría. |
| **Notas** | Notas personales con etiquetas para organizarlas. |
| **Métodos de pago** | Efectivo, transferencias, tarjetas… las tarjetas se crean solas al registrarlas. |
| **Categorías** | Un sistema unificado de categorías: las mismas sirven para transacciones, despensa, plazos y más. |

<a id="características"></a>

- **Multi-moneda**: elige tu moneda preferida (EUR, MXN o USD) y la app la recuerda.
- **Diseño responsive**: funciona en celular y en computadora, con tema claro u oscuro.
- **Tus datos, privados**: cada usuario ve solo su información.

## Cómo empezar

1. Ve a la app y crea tu cuenta (puedes usar tu correo o continuar con Google).
2. En **Métodos de pago** ya tienes 3 globales precargados (nómina, transferencia y efectivo). Agrega tus cuentas.
3. Registra tus **tarjetas** (las tarjetas de crédito generan su método de pago automáticamente).
4. Agrega tus primeras **transacciones** o **pagos recurrentes**.
5. Revisa tu **Dashboard** cada mes para ver cómo vas.

Todo se guarda bajo tu cuenta: puedes usarlo desde tu celular, computadora o tableta.

<a id="documentación-técnica"></a>

## Tecnologías y arquitectura

### Índice técnico

[Tecnologías y arquitectura](#tecnologías-y-arquitectura) · [Desarrollo local](#desarrollo-local) · [Variables de entorno](#variables-de-entorno) · [Comandos](#comandos) · [Organización del proyecto](#organización-del-proyecto) · [Base de datos](#base-de-datos) · [API e integraciones](#api-e-integraciones) · [Seguridad y privacidad](#seguridad-y-privacidad) · [SEO y rastreo](#seo-y-rastreo) · [Verificación](#verificación) · [Despliegue](#despliegue) · [Solución de problemas](#solución-de-problemas) · [Colaboración](#colaboración) · [Licencia](#licencia)

[Arquitectura](#arquitectura) · [Enrutamiento](#enrutamiento) · [Autenticación / Middleware](#autenticación--middleware) · [Tipos](#tipos) · [Módulos](#módulos) · [Textos UI centralizados (i18n)](#textos-ui-centralizados-i18n) · [Formularios](#formularios) · [Filtros y estado en URL](#filtros-y-estado-en-url) · [Componentes](#componentes) · [Dashboard](#dashboard) · [Gráficas de Analíticas](#gráficas-de-analíticas) · [Manejo de errores](#manejo-de-errores) · [PWA](#pwa) · [Accesibilidad](#accesibilidad) · [Validaciones pendientes](#validaciones-pendientes)

### Stack

| Capa | Tecnología |
|---|---|
| Framework | [Astro](https://astro.build) (SSR) |
| UI interactiva | [React 19](https://react.dev) |
| Estilos | [Tailwind CSS v4](https://tailwindcss.com) |
| Base de datos | [Turso](https://turso.tech) (libSQL) |
| Autenticación | [Clerk](https://clerk.com) |
| Despliegue | Netlify |

### Arquitectura

```
cliente (navegador) → Astro SSR / API Routes → Repositorios → Turso (libSQL)
                          ↕
                    Clerk (Auth)
```

- **SSR-first**: Astro renderiza en servidor; los datos se obtienen vía repositorios en el frontmatter de la `.astro` y la página llega renderizada al cliente.
- **React 19** se hidrata con `client:load` donde hay interactividad en cliente. En el Dashboard, las pestañas, el selector de mes y las gráficas de Recharts son islas con datos preparados en el servidor.
- **API REST**: endpoints en `src/pages/api/*` construidos con factories en `src/lib/server/api-routes.ts` y helpers en `src/lib/server/api-helpers.ts`.
- **Sin ORM**: queries SQL directas con `@libsql/client/web` y bind params `?`.
- **Prefetch deshabilitado**: `prefetch: false` en `astro.config.mjs` (el `ClientRouter` por defecto precarga todo en hover, duplicando el fetch SSR por navegación).

### Enrutamiento

Enrutamiento i18n por directorio `[locale]` (config `i18n` en `astro.config.mjs`):
`prefixDefaultLocale: true` (todos los locales con prefijo, incluido el por defecto),
`redirectToDefaultLocale: false` y `fallbackType: "redirect"`. La ruta `src/pages/index.astro` redirige `/` a `/es/` conservando los parámetros de consulta.
`Astro.currentLocale` resuelve el locale de la URL; el patrón estándar en páginas es:

```ts
const locale = resolveLocale(Astro.currentLocale);
const t = getLocaleDict(locale);
```

```
/                          → Redirige a /es/ (landing por defecto)
/es                        → Landing pública (prerender, español)
/en                        → Landing pública (inglés)
/es/app                    → Redirige a /es/app/dashboard (logueado) o /es/app/login
/en/app                    → Ídem localizado
/es/app/login              → Pública
/es/app/dashboard          → Resumen mensual y Analíticas
/es/app/{transactions, cards, installments, recurring-payments, cashback,
     shopping, pantry, tasks, notes, events, payment-methods, categories}
/en/app/...                → Mismas rutas en inglés
/api/{modulo}/             → CRUD list (GET/POST)
/api/{modulo}/[id]         → CRUD single (GET/PATCH/PUT/DELETE)
/api/{modulo}/[id]/monthly → Sub-ruta anidada (recurring-payments)
/api/card-monthly/…        → Cálculo de deuda y historial
```

- Los enlaces internos se generan con `getRelativeLocaleUrl(locale, "/app/...")` (import de `astro:i18n`) para conservar el prefijo de idioma.
- Las rutas `/api/*` no llevan prefijo de locale.
- **Cambio de idioma**. El enlace de globo muestra el idioma de destino (ES o EN) y conserva la ruta, los parámetros y el fragmento. En la portada usa `/es/` y `/en/`.

El build prerenderiza la landing `[locale]/index.astro` en ambos idiomas y el archivo público `/robots.txt`. Todo `/app/*` usa SSR porque depende de la autenticación y la base de datos.

### Autenticación / Middleware

`src/middleware.ts` deja pasar la raíz y las páginas prerenderizadas sin cargar los secretos de Turso y Clerk. Para las demás rutas SSR y la API carga `src/lib/server/request-middleware.ts`. El login usa la sesión de Clerk para decidir si redirige al Dashboard. La consulta del perfil local se realiza al entrar en la sección privada.

1. Clerk valida la sesión.
2. `findOrCreate(clerkId)` crea el usuario local si no existe.
3. `needsSync` — si falta email o display_name, sincroniza desde la API de Clerk (evita la llamada HTTP en cada request).
4. Inyecta `context.locals.userId`, `context.locals.createdAt` y `context.locals.user`.
5. Sin sesión, las rutas de la app redirigen al login del idioma solicitado, con o sin barra final. El propio login permanece público. Las rutas antiguas `/app/*` redirigen a `/es/app/*`.
6. Si falla la resolución del usuario, el middleware detiene la solicitud antes de consultar datos privados. Las páginas muestran un aviso localizado (HTTP 503, sin caché) con opciones para reintentar la ruta original o volver al inicio. La API devuelve JSON con HTTP 500.

Si falla un cambio de mes en el Dashboard, Resumen y Analíticas conservan los datos anteriores. El aviso identifica el mes que sigue visible y permite reintentar la consulta.

Páginas públicas: `/es/`, `/en/`, `/es/legal/`, `/en/legal/`, `/es/app/login` y `/en/app/login`; `/` redirige a `/es/`. Hooks de React desde `@clerk/astro/react` (no `@clerk/clerk-react`).

#### Localización de componentes de Clerk

Los componentes de Clerk (UserButton, SignIn/SignUp) se localizan por idioma con `@clerk/localizations`. El mapeo locale → recurso vive en `getClerkLocalization(locale)` (`src/lib/i18n/clerk-localizations.ts`): `es` → `esES`, `en` → `enUS` (default `esES`). La integración `clerk()` en `astro.config.mjs` recibe `localization: getClerkLocalization(DEFAULT_LOCALE)` como valor por defecto (solo afecta a componentes embebidos, no al Account Portal) y `prefetchUI: true`, independiente del `prefetch: false` de navegación Astro. `ClerkLocaleBridge` (`src/components/ui/ClerkLocaleBridge.tsx`, isla `client:load` en `AppLayout` y `login.astro`) ajusta la localización al locale de la página con `updateClerkOptions({ localization })` desde `@clerk/astro/client`.

<a id="para-desarrolladores"></a>

## Desarrollo local

### Requisitos de desarrollo

- Node.js **26.0.0 o superior**.
- pnpm **12.31.0**, fijado en `packageManager` de [package.json](package.json) para ambos workflows.

1. Desde la raíz ejecuta `pnpm install --frozen-lockfile`.
2. Copia [`.env.example`](.env.example) a `.env.development`. Configura las claves de la misma instancia de desarrollo de Clerk y las credenciales de una base independiente de Turso.
3. Sigue la [preparación de la base](#base-de-datos) antes de abrir la app privada.
4. Ejecuta `pnpm run dev`, abre la URL que indique Astro y entra en `/es/` o `/en/`.

Los comandos de instalación, desarrollo y build los ejecuta el usuario; el agente indica qué comando debe ejecutar y revisa la salida que comparta.

## Variables de entorno

| Variable | Finalidad | Obligatoria | Alcance | Entorno |
| --- | --- | --- | --- | --- |
| `SITE_URL` | Origen HTTP(S) para metadatos y sitemap | No | Servidor público | Build y prueba del sitio |
| `NODE_ENV` | Modo de ejecución | Sí | Servidor secreto | `development`, `test`, `production` |
| `RATE_LIMIT_POINTS` | Escrituras por intervalo (5) | No | Servidor secreto | SSR |
| `RATE_LIMIT_DURATION` | Segundos por intervalo (60) | No | Servidor secreto | SSR |
| `TURSO_DB_URL` | URL remota de Turso | Sí | Servidor secreto | SSR y semilla |
| `TURSO_DB_TOKEN` | Token de Turso | Sí | Servidor secreto | SSR y semilla |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | Inicialización de Clerk | Sí | Cliente público | Desarrollo y build |
| `CLERK_SECRET_KEY` | Sesiones y perfiles de Clerk | Sí | Servidor secreto | SSR |

`astro.config.mjs` valida la clave pública al compilar. El middleware omite la carga dinámica del módulo que importa `astro:env/server` durante el prerenderizado de portadas y robots. CI usa `NODE_ENV=test` en las pruebas y `NODE_ENV=production` con una clave pública ficticia al compilar. Para SSR configura los tres secretos y `NODE_ENV`.

En Netlify define `SITE_URL=https://oprp.marcvspt.tech` solo en Production, con alcance Builds y sin marcar `Contains secret`. Para otro dominio usa su origen HTTPS sin ruta, consulta ni fragmento. `astro.config.mjs` lee el entorno del proceso mediante `getEnv` y valida el origen HTTP o HTTPS con el esquema y una comprobación adicional. Copiar `.env.example` no basta. En PowerShell puedes ejecutar `$env:SITE_URL="https://example.com"` antes de compilar y mantener la variable para `pnpm run test:site`.

Usa `NODE_ENV=development` en `.env.development` y `NODE_ENV=production` en `.env.production` y en las funciones de Netlify. Actualmente este valor no activa funciones de la aplicación. Cada función futura de desarrollo requerirá `NODE_ENV === "development"` y su propia bandera `DEV_` en `true`. Las banderas se declararán con `envField.boolean` en el servidor y estarán desactivadas por defecto.

## Comandos

| Comando | Finalidad y efecto | Requisito o destino |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | Instala sin modificar el lockfile | Raíz del proyecto |
| `pnpm run dev` | Inicia Astro localmente | Entorno de desarrollo, Clerk y Turso |
| `pnpm run build` | Genera `dist/` y la salida del adaptador | Clave pública de Clerk y entorno de build |
| `pnpm run preview` | Previsualiza la compilación local | Build reciente y configuración SSR |
| `pnpm run check` | Ejecuta `astro check` por separado | Compatibilidad pendiente con TypeScript 7 |
| `pnpm run test` | Pruebas unitarias y de integración local | Sin credenciales ni build |
| `pnpm run test:site` | Inspecciona `dist/` | Mismo `SITE_URL` que el build |
| `pnpm run db:seed:dev --dry-run` | Valida archivos sin conectar | Desarrollo, `.env.development` |
| `pnpm run db:seed:prod --dry-run` | Valida archivos sin conectar | Producción, `.env.production` |
| `pnpm run db:seed:dev` | Escribe esquemas y catálogo | Solo propietario, Turso de desarrollo |
| `pnpm run db:seed:prod` | Escribe esquemas y catálogo | Solo propietario, Turso de producción |
| `pnpm run ci` | Instala con lockfile congelado, prueba y valida dos builds | Node.js 26+, pnpm 12.31.0 y acceso a dependencias |
| `pnpm run security` | Ejecuta audit, Bearer y TruffleHog | Git, Docker en ejecución con contenedores Linux y acceso al registro e imágenes |
| `pnpm run astro --help` | Muestra ayuda de Astro | Dependencias instaladas |
| `pnpm audit --audit-level high` | Audita dependencias con umbral alto | CI de seguridad, acceso al registro |

<a id="estructura-del-proyecto"></a>

## Organización del proyecto

```
db/                       → seed.js y esquemas iniciales en schemas/
public/                   → Archivos con URL estable
scripts/checks/           → Comprobaciones locales y de GitHub Actions
tests/                    → unit/, integration/, helpers/ y site/
src/
  assets/                 → Originales optimizables
  styles/global.css       → Estilos globales
  pages/
    [locale]/index.astro  → Landing pública (prerenderizada)
    [locale]/app/*.astro  → Páginas de la app (SSR, protegidas)
    api/**/               → API Routes (CRUD por módulo, sin prefijo de locale)
  components/
    ui/                   → UI compartida landing + app
    app/ui/               → UI propia de la app
    app/{modulo}/         → Componentes específicos por sección
    landing/              → Componentes de la landing
  layouts/
    BaseLayout.astro      → <head>, ClientRouter, tema, título
    AppLayout.astro       → Sidebar + main
    LandingLayout.astro   → Header + slot + Footer
  lib/
    modules/{modulo}/     → Repositorios y lógica de dominio
    types/                → Tipos de dominio, contratos API y navegación
    site.ts               → Identidad de producto compartida
    links.ts              → URLs externas
    navigation.ts         → Navegación localizada de app y landing
    catalog/landing.ts    → Características por ID, orden e iconos
    server/
      api-routes.ts       → Factories CRUD de la API
      api-helpers.ts      → Helpers de rutas API
      db/                 → Cliente Turso y helpers SQL
    i18n/
      es.ts               → Diccionario de textos UI (español) + tipo `Locale`
      en.ts               → Diccionario de textos UI (inglés)
      locale.ts           → `LOCALES`, `LocaleCode`, `getLocaleDict(code)`
      LocaleProvider.tsx  → `LocaleContext` + `useLocaleDict()` para islas React
      clerk-localizations.ts → `getClerkLocalization` (mapeo locale → `@clerk/localizations`)
      category-labels.ts  → displayCategoryName (nombres de sistema → display)
      payment-method-labels.ts → displayPaymentMethodName (globales → display)
      form-fields.ts      → Helpers de campos de formulario (parametrizados con `t`)
      filter-fields.ts    → Constantes de filtros (textos parametrizados con `t`)
      general-fields.ts   → Constantes de botones/CTAs (textos parametrizados con `t`)
    dashboard/            → load.ts (SSR) + cálculos del Dashboard
    ui/                   → Cliente HTTP, theme, sidebar y hooks
  middleware.ts           → Clerk + locale por ruta
```

La identidad del producto se define en `src/lib/site.ts` y las URLs externas en `src/lib/links.ts`. Los textos traducibles permanecen en `es.ts` y `en.ts`; OPRP conserva sus diccionarios en lugar de añadir un `texts.ts` paralelo. `src/lib/navigation.ts` construye los menús con URLs localizadas. La landing une los textos de `landing.features` con `src/lib/catalog/landing.ts` por ID estable, sin emparejar arrays por posición.

El logo completo está en `src/assets/logo.svg`: icono y «Open PRP» en un solo SVG con letras trazadas, sin depender de fuentes. `src/components/ui/BrandLogo.astro` lo reutiliza en el encabezado y pie de la landing, el menú lateral y el login, con el color primario del tema y nombre accesible desde `SITE_DATA.name`. `src/assets/logo-icon.svg` contiene el mismo icono por separado y `BaseLayout.astro` lo importa directamente como favicon con `?url&no-inline`. En producción, su URL incluye un hash del contenido para actualizar el icono cuando cambia, sin reutilizar la URL anterior en caché. `public/favicon.svg` conserva una copia idéntica para accesos directos a la ruta anterior; `public/favicon.ico` ofrece el mismo símbolo como respaldo.

Solo la landing muestra «Apóyame» en su navegación de escritorio y móvil. `SupportPopover.astro` usa un popup con Popover API nativa en escritorio (Escape, clic fuera y posición ajustada al viewport por `support-popover.ts`). En celular usa un panel expandible `details`/`summary` dentro del menú, sin depender del popup flotante; se cierra al cerrar el menú o elegir un enlace. Ambas variantes reutilizan `SupportLinks.astro` para abrir Buy Me a Coffee y GitHub Sponsors en pestañas nuevas, con URLs en `links.ts`, textos en español e inglés y temas claro y oscuro.

Los repositorios y cálculos de dominio permanecen en `src/lib/modules/`. Las utilidades de API y BD viven en `src/lib/server/`, mientras que las peticiones browser usan `src/lib/ui/api-client.ts`. Los tipos se importan del archivo concreto con `@/lib/types/`; no existe el alias `@/types/` ni el barrel `general.ts`.

### Tipos

Tipos de dominio y contratos en `src/lib/types/`, importados desde sus archivos concretos. `api.ts` define `ApiResponse`, `PaginatedResponse`, los códigos de error y sus parámetros; `site.ts` define navegación e IDs de características. Convenciones:

- Todos los IDs son `string` (UUID, `TEXT PRIMARY KEY` en SQL)
- `category_id`, `payment_method_id`, `card_id`, `list_id`, `despensa_item_id` son `string | null` si opcionales
- `amount`, `total`, `balance` son `number`
- `created_at` es string ISO
- `CategoryType`: `"global" | "personal"`; `PaymentMethodType`: `"global" | "personal" | "card"`
- Sin `any`, sin `scope`, sin `family_id`. Args de bind: `(string | number | boolean | null)[]`

### Módulos

Cada módulo en `src/lib/modules/{name}/` contiene `repository.ts` (CRUD + queries específicas) y, opcionalmente, lógica extra.

#### Repositorios — patrones

- Queries con `db.execute({ sql, args })` y bind params `?`.
- `nextSeq("table")` para `seq`.
- **Categorías**. `CategoryRepository` en `src/lib/modules/transactions/categories.ts` consulta los nombres visibles. La API rechaza duplicados con HTTP 409.
- **Pagos recurrentes**. `upsertMonthly()` guarda el importe, tipo, categoría y método de pago del mes. Al eliminar la plantilla, se quitan los registros futuros pendientes. Si quedan registros mensuales, `archived_at` oculta la plantilla de Administración y bloquea nuevas altas mensuales. Los registros conservados siguen disponibles en Resumen e Historial.
- **Cards**: al crear/actualizar/eliminar una tarjeta, sincroniza el `PaymentMethod` asociado.
- **Shopping**: `ShoppingRepository` (artículos) + `ShoppingListRepository` (listas). `complete()` finaliza la lista y sus artículos; `delete()` borra lista + artículos. El nombre de lista es opcional (la UI muestra fecha+hora local por defecto).

#### Card Monthly (`calculator.ts`)

`calculateCardDebt(cardId, month)`:

```
Deuda = SUM(transacciones del mes)
       + SUM(cuota mensual de plazos activos)
       + SUM(pagos recurrentes del mes)
       - SUM(cashback aplicado)
```

El mes de la tarjeta es el **mes de corte**. Transacciones y cashback abarcan desde el día siguiente al corte anterior hasta el corte seleccionado, incluido. Los cortes 29–31 se ajustan al último día de los meses cortos sin repetir cargos entre periodos.

En el resumen e historial de Tarjetas se mantienen visibles el **adeudo del mes**, el **monto pagado** y el **saldo no pagado**, incluso después de registrar un pago total o parcial. `statement_balance` conserva el adeudo bruto y `paid_amount` el pago registrado. El saldo no pagado es informativo: al cerrar el mes con un pago parcial, su pendiente neto queda en cero y el remanente se registra como cargo del mes siguiente, sin contar dos veces la deuda.

En Resumen, el borde y la etiqueta de una tarjeta pagada a tiempo usan el azul `info` del tema; los pagos tardíos conservan el rojo. Historial también usa azul para la etiqueta de pagado. Los bordes de tarjetas pendientes indican la proximidad del vencimiento.

Los plazos usan la fecha de compra (`start_date`) para determinar el primer corte: una compra hasta el día de corte entra en ese mes; después del corte, entra en el siguiente. A partir de ahí se cuenta una cuota por mes de corte, usando los mismos helpers de `date.ts` en Plazos, Tarjetas y Dashboard. Sin tarjeta de crédito con corte, empiezan en el mes de compra. La fecha límite de pago se calcula por separado; cuando el día de pago es menor o igual al de corte, cae en el mes siguiente.

Por ejemplo, una compra del **13/12/2025 a 9 meses**, con corte y pago el día **7**, tiene cuotas de **enero a septiembre de 2026**: la primera corta el 7 de enero y vence el 7 de febrero; la última corta el 7 de septiembre y vence el 7 de octubre. En agosto quedan **1/9** cuotas después de ese mes; en septiembre se muestra **0/9** y se incluye la última cuota en la tarjeta; en octubre deja de aparecer entre los plazos vigentes y no aporta cuota a la tarjeta. El progreso representa el calendario de cuotas, no pagos confirmados. Las lecturas lo calculan sin actualizar la BD; los saldos mensuales de tarjetas siguen siendo snapshots persistidos al solicitar su cálculo.

#### Categories

- `UNIQUE(user_id, name)` exige nombres únicos por usuario. La semilla comprueba los nombres globales explícitamente porque `user_id` es `NULL`.
- `type: "global"` (precargadas) o `"personal"` (creadas por el usuario).
- `sections` (JSON) — en qué módulos aparece la categoría.
- `displayCategoryName()` en `src/lib/i18n/category-labels.ts` separa el valor almacenado (inglés, minúsculas, guiones) de la representación visual.

### Textos UI centralizados (i18n)

- **Un diccionario por idioma** en `src/lib/i18n/`: `es.ts` (define el tipo `Locale = typeof es`) y `en.ts` (tipado como `Locale`). `locale.ts` exporta `LOCALES` (`["es", "en"]`), `LocaleCode` y `getLocaleDict(code)`. **No usar barrels ni `index.ts`**.
- **Consumir siempre con `t`**: en SSR/páginas se usa `const t = getLocaleDict(Astro.currentLocale ?? "es")`; en islas React se pasa `locale` por prop y se resuelve con `getLocaleDict(locale)`, o se usa el contexto `useLocaleDict()` (el contenedor envuelve su árbol en `<LocaleProvider locale={locale}>`). Nunca importar `es` directamente para leer textos.
- **Cadenas compartidas**: diccionario interno `shared` (no exportado) con los valores repetidos entre secciones; cada sección apunta a él con su propia clave (`field.category: shared.category`, `filter.allCategories: shared.allCategories`). Las secciones siguen independientes y pueden divergir creando una clave `shared` distinta. Existen claves separadas para singular/plural/título y para textos canónicos distintos.
- **Nunca hardcodear textos UI**: importar el helper parametrizado con `t` (`general-fields.ts`, `filter-fields.ts`, `form-fields.ts`) o acceder a `t.*`. Los datos del usuario (nombres, descripciones) nunca van al diccionario.
- Strings dinámicos como funciones: `t.common.deleteConfirm(label)`, `t.shopping.toBuy(n)`, `t.error.message(msg)`.
- **Homologación de nombres de sistema**: `displayCategoryName(cat, t)` (`category-labels.ts`) y `displayPaymentMethodName(pm, t)` (`payment-method-labels.ts`) leen de `t.categoryLabels.*` / `t.paymentMethodLabels.*`.
- **Moneda global**. El servidor usa la preferencia de la cuenta al crear transacciones, plazos, cashback y pagos recurrentes. Los formularios no incluyen un selector de moneda. Al editar se conserva la moneda original, sin conversiones.

### Formularios

Helpers en `src/lib/i18n/form-fields.ts` (todos parametrizados con `t`):

```ts
fieldType(t)              → select tipo (expense/income)
paymentMethodField(t, pms) → select métodos de pago
categoryField(t, cats)     → select categorías
cardField(t, cards)        → select tarjetas
dateField(t, name?)        → input date
CURRENCY_OPTIONS / TYPE_OPTIONS → opciones
INPUT_CLASS / COLOR_CLASS → clases
```

- Los textos de botones/CTAs viven en `general-fields.ts` (`BTN_EDIT(t)`, `BTN_SAVE(t)`, …) y los de filtros en `filter-fields.ts` (`FILTER_ALL_MONTHS(t)`, `FILTER_SEARCH_DESC(t)`, `BTN_CLEAR(t)`, …); las constantes puramente CSS (clases) se mantienen estáticas.

- Orden estándar de campos: **Fecha → Tipo → Descripción → Montos → Moneda → Método pago/Tarjeta → Categoría → Específicos**.
- `required: true` → `NOT NULL` en schema SQL.
- Decimales: raw string en `onChange`, convertir a número en `handleSubmit`.
- Color picker: `w-full`, sin botón reset.
- Todo label/input con `htmlFor`/`id`.

### Filtros y estado en URL

- **La URL es la fuente de verdad.** Tab, filtros y search se restauran desde query params. Sin params → valores predeterminados.
- Cambios de filtro/tab no recargan: `history.pushState`/`replaceState` + fetch en cliente.
- Filtros en valor predeterminado no agregan params; al elegir uno específico, sí. Tab activa siempre en `?tab=` (nunca `#hash`; hashes viejos se adoptan en cliente).
- Filtros interoperables (AND).
- Los `*Filterable` usan `useFilteredData` (`src/lib/ui/useFilteredData.ts`): maneja filtros, fetch, URL y estado de error (`error`, mostrado como banner `role="alert"`). El estado inicial de filtros se restaura desde la URL; excluye `tab` (lo gestiona `TabBar`).
- Cada sección declara los parámetros gestionados, locale y defaults de `useFilteredData`. El hook elimina filtros retirados de la URL, conserva params ajenos, hash y estado de navegación, y omite defaults de la URL. Valida HTTP y el envelope API, cancela peticiones previas, descarta respuestas obsoletas y limpia errores al recuperarse. `searchValue` controla la búsqueda con debounce de 300 ms; `popstate` restaura filtros y búsqueda. Plazos muestra Activo por defecto; Inactivo usa `active_only=inactive` y Ambos usa `active_only=false`. El estado se evalúa respecto al mes seleccionado (o al actual): el plazo sigue activo durante su última cuota, incluso con `0/x`, y pasa a inactivo el mes siguiente. Con mes concreto, Ambos incluye los plazos iniciados hasta ese mes.
- **Transacciones y administración de Plazos** usan paginación de 50 registros por página y el componente compartido `Pagination.tsx`. La página se guarda en `?page=` junto con los filtros; al cambiar o limpiar un filtro se vuelve a la primera página. Sus APIs devuelven `{ data, total, page, pageSize }`. Si un borrado deja la página fuera del rango disponible, Plazos vuelve a la última página válida, también después de un refresco SSR.
- `TabBarWithMonth` dispatchea `window.dispatchEvent(new CustomEvent("monthchange", { detail: { month } }))`. Lo escuchan `RecurringPaymentsMonthly`, `RecurringPaymentsHistory`, `CreditCardSummary`, `CardsHistory` para refetchear.

#### Filtro de mes

- Antigüedad < 12 meses: meses desde el registro hasta el actual + el siguiente.
- Antigüedad ≥ 12 meses: últimos 12 meses incl. actual + el siguiente.
- Opción "Últimos 12 meses" (`FILTER_ALL_MONTHS(t)`).
- **Resumen general** → mes actual por defecto. **Historial/registros** → "Últimos 12 meses" por defecto.
- Sin `month`, las APIs y SSR aplican `lastYearWindow(createdAt)` (`src/lib/date.ts`) en vez de todo el histórico. En Plazos, el rango selecciona los calendarios de cuotas que coinciden con esa ventana y se combina con Activo, Inactivo o Ambos; no exige que la compra tenga menos de un año. El resumen mensual y los cálculos de tarjetas conservan la vigencia por mes de corte sin paginación.

### Componentes

#### UI compartida (`src/components/ui/`)

| Componente | Descripción |
|---|---|
| `Preferences.astro` | Enlace de idioma e interruptor de tema claro u oscuro. Sigue al sistema hasta guardar una elección en `localStorage`. |
| `Select.tsx` | Selector con búsqueda por prefijo al escribir. Las flechas, Inicio y Fin mueven el resaltado. Enter o Espacio confirma y Escape cancela. El desplegable usa un portal ajustado a la pantalla y admite `fitWidest`. |
| `MultiSelect.tsx` | Selección múltiple con checkboxes |
| `ErrorBoundary.tsx` | Error boundary React (`role="alert"` con `t.error.message`) |

#### UI de App (`src/components/app/ui/`)

| Componente | Descripción |
|---|---|
| `CrudModal.tsx` | Modal CRUD genérico (disparado por `data-create="module"` / `data-edit-{module}="id"`) |
| `FormModal.tsx` | Modal base: focus trap, Escape, autofocus, ARIA |
| `ConfirmDelete.tsx` / `DeleteHandler.astro` | Confirmación de borrado sin `confirm()` nativo |
| `ToggleHandler.astro` | Toggle delegado: actualiza la sección al guardar y revierte el checkbox si falla |
| `DataTable.astro` | Tabla con prop `ariaLabel` (`.astro`) |
| `TabBar.tsx` | Tabs APG; en móvil se convierten en Select custom |
| `TabBarWithMonth.tsx` | `TabBar` + `MonthSelector` + evento `monthchange` |
| `MonthSelector.tsx` | Navegación mensual |
| `FilterSelect.tsx` | Select que navega a un href con el filtro |
| `FilterLinks.astro` | Pills de filtro con estado activo |
| `CurrencySelect.tsx` | Guarda la moneda de la cuenta mediante la API |
| `PageHeader.astro` | Título y botón de alta (`createLabel`/`createModule`). Por debajo de 420 px muestra «Agregar» y conserva la acción completa para lectores de pantalla. |
| `Sidebar.astro` | Navegación desde `getAppNavigation` + Preferences + CurrencySelect + UserButton |

#### Implementación del modal CRUD

`CrudModal.tsx` compone `CrudField.tsx` para renderizar campos, `useCrudModal.ts` para cargar y guardar, y `crud-form.ts` para defaults, visibilidad y payload. Los tipos están centralizados en `src/lib/types/crud.ts`; `Field` es una unión discriminada que exige opciones para selects y limita propiedades numéricas a campos de número. Los arrays de campos se tipan en SSR antes de serializarlos.

La edición muestra carga y errores dentro del modal, cancela cargas al cerrar o cambiar de registro y bloquea guardar hasta recibir datos. Los valores numéricos permanecen como strings hasta submit, se convierten con `Number` y se validan contra valores no finitos y mínimos. Un número opcional vacío se envía como `null`; los obligatorios vacíos o inválidos muestran un error traducido. Guardar y eliminar cierran el modal y actualizan la sección sin recargar la página, conservando la URL.

#### Actualización tras guardar o eliminar

El evento compartido `datachange` comunica el módulo modificado. `src/lib/ui/data-refresh.ts` coordina la actualización de la sección visible y las dependencias relacionadas. Transacciones, cashback y despensa refetchean mediante `useFilteredData` sin reemplazar su interfaz ni perder filtros o búsqueda. Si una eliminación deja la página actual fuera del rango disponible, la paginación se ajusta.

Las secciones con tablas o resúmenes SSR conservan Astro: solicitan la URL actual con el header `X-Open-PRP-Refresh: content`. `AppLayout` devuelve solo contenido, evitando volver a renderizar el shell y consultar el sidebar. La respuesta es privada y no se cachea; `Vary` distingue el HTML parcial del documento completo. El cliente reemplaza solo el bloque `[data-module]` con las [utilidades de swap de Astro](https://docs.astro.build/en/guides/view-transitions/#building-a-custom-swap-function), limpia las islas retiradas y permite hidratar las nuevas. Se conservan URL, tab, mes y scroll; el sidebar y la sesión permanecen montados.

Las consultas de filtros, paginación y cambios de mes muestran una ruedita con una etiqueta accesible. En Tarjetas, las consultas de Resumen e Historial muestran la ruedita junto al título y mantienen los datos visibles mientras cargan. Durante los refrescos coordinados, `RefreshStatus.astro` la muestra abajo a la derecha y ofrece reintentar si falla la actualización visual. El reintento solo vuelve a consultar datos. Los refrescos previos se cancelan al iniciar otro o navegar. Los toggles de tareas usan un único listener delegado y el mismo mecanismo de actualización.

#### Componentes por sección (`src/components/app/{modulo}/`)

- **Dashboard**: `TabBarWithMonth.tsx` para las pestañas y el selector compartido. `DashboardPanels.astro` carga ambos paneles. `CategoryExpensesChart.tsx`, `DailyActivityChart.tsx` y `MonthlyMovementCharts.tsx` renderizan las gráficas de Recharts.
- **Transacciones**: `TransactionsFilterable.tsx`.
- **Plazos**: `InstallmentsFilterable.tsx` + `InstallmentsSummary.tsx`. El resumen usa el mismo selector mensual que tarjetas y pagos recurrentes, junto a las tabs y solo visible en Resumen. Parte del mes actual; `summary_month` conserva la selección sin alterar los filtros de administración. Los datos iniciales llegan por SSR y se actualizan sin recarga desde `/api/installments/summary`, con cancelación y errores visibles. Al terminar de hidratar, el resumen comprueba la URL para recuperar cambios de mes realizados durante la carga. Muestra los plazos vigentes y las cuotas restantes al cierre del mes elegido, sin modificar la BD.
- **Meses de URL**: `month` y `summary_month` solo aceptan las opciones de `getMonthOptions(12, createdAt)` (meses disponibles desde el alta, máximo último año, más mes siguiente). El middleware sustituye valores fuera de rango de URLs de la app por los predeterminados mediante una redirección 303 explícita, conservando los demás filtros y evitando bucles por el reenvío de parámetros en Netlify. Devuelve JSON 400 si se solicitan directamente a la API. La UI aplica la misma validación; un mes no disponible vuelve al valor predeterminado.
- **Cashback**: `CashbackFilterable.tsx`.
- **Despensa**: `PantryFilterable.tsx`.
- **Tarjetas**: `CreditCardSummary.tsx` + `CardsHistory.tsx`.
- **Pagos recurrentes**: `RecurringPaymentsMonthly.tsx` + `RecurringPaymentsHistory.tsx`. En **Administrar pagos recurrentes** puedes configurar un día del mes opcional (1–31). Al agregar un pago a un mes se guarda ese día en el registro mensual. Editarlo también actualiza los registros del mes actual y de meses futuros.
- **Compras**: `ShoppingList.tsx`.

#### Patrón de locale en islas React

Toda isla (`client:load`) recibe `locale` desde la página SSR (`<X locale={locale} />`) y resuelve sus textos con `getLocaleDict(locale)`. Los componentes que usan `useLocaleDict()` (Select, MultiSelect, MonthSelector) deben estar envueltos en `<LocaleProvider locale={locale}>` por su contenedor (`TabBar`, `TabBarWithMonth`, `*Filterable`, `CrudModal`, `ConfirmDelete`, `ShoppingList`, etc.). Los `*Filterable` reciben además los datos iniciales SSR como props.

#### Reglas de uso Select vs MultiSelect

- Filtro de mes → siempre `Select` custom.
- Cualquier otro filtro con conjunto de opciones → `MultiSelect`.
- Seleccionar todas las opciones → todos los registros (sin restricción).

#### Tabs (patrón APG)

`role="tablist"` + `aria-label`; tabs con `role="tab"`, `aria-selected`, `aria-controls`, roving `tabIndex`, navegación ←/→/Home/End; paneles `role="tabpanel"` + `aria-labelledby` + `tabindex="0"`. Implementado en `TabBar.tsx` y duplicado en `ShoppingList.tsx`. En móvil, las tabs se convierten en Select custom (misma línea que el filtro de mes).

### Dashboard

- **Resumen** es la pestaña predeterminada. Comparte el selector de mes con **Analíticas** (`?tab=analytics`). Cambiar el mes refresca ambos paneles a partir de un fragmento SSR.
- `src/lib/dashboard/load.ts` lee los movimientos del mes directamente de los repositorios. La pantalla Tarjetas guarda los estados abiertos mediante `POST /api/card-monthly/calculate`. Al pagar con `POST /api/card-monthly/pay`, el remanente queda registrado con la misma moneda y con la fecha del siguiente corte ajustada al mes.
- Resumen destaca el balance mensual en el mismo panel que los ingresos, gastos, cuotas y gastos recurrentes. Parte de la moneda preferida cuando tiene datos. Debajo se muestran los conteos de tarjetas, tareas, eventos, compras y pagos recurrentes. Los saldos pendientes de tarjeta se totalizan por moneda. Los cortes con varias monedas muestran un aviso y quedan fuera del total. El historial conserva los importes previos y etiqueta los que tienen moneda sin confirmar.
- El bloque de tarjetas calcula los saldos pendientes con los cargos y cashback del corte, las cuotas del mes y los gastos recurrentes marcados como pagados. Muestra las tarjetas con adeudo por orden de vencimiento. Las pagadas aparecen atenuadas al final y conservan su estado, importe y fecha de pago cuando están disponibles. Si todas están pagadas, el total pendiente es cero y las tarjetas siguen visibles. El enlace a Tarjetas abre el mes seleccionado.
- Los gastos con crédito y su cashback se asignan al **mes del corte**, usando `cardStatementPeriod`: se excluye el corte anterior y se incluye el actual, ajustando días 29–31 a meses cortos. Una compra posterior al corte afecta el balance del mes siguiente; el día de pago no desplaza ese mes. Se consultan el mes seleccionado y el anterior para incluir todo el periodo de cada tarjeta, sin sumar nuevamente los snapshots de deuda. Las tarjetas sin corte y los demás métodos usan el mes calendario; los ingresos de transacciones también conservan ese criterio.
- Los filtros de Transacciones usan el mes calendario. Las cuotas conservan su calendario de cortes, los recurrentes su mes asignado y los pagos parciales el descuento del remanente trasladado al siguiente mes.

#### Gráficas de Analíticas

Abre **Dashboard → Analíticas** y elige un mes. Recharts se carga al abrir la pestaña. El selector de mes actualiza todas las gráficas. Cada bloque ofrece un selector de moneda si tiene importes en varias y parte de la moneda preferida cuando hay datos para ella. Los importes se muestran por separado, sin conversiones. En español se usa el formato de México (`es-MX`), con coma para miles y punto para decimales, por ejemplo `12,345.67 MXN`. En inglés se usa `en-US`. Los ejes muestran importes abreviados y los tooltips muestran el importe con dos decimales y el código de moneda.

| Gráfica | Qué muestra |
| --- | --- |
| **Ingresos y gastos por día** | Dos áreas superpuestas con curvas suaves. El eje incluye el mes seleccionado y se amplía si algún movimiento de ese periodo tiene fecha en el mes anterior. Las etiquetas muestran día y mes. El tooltip muestra ambos importes del día. Los días sin actividad tienen valor cero. |
| **Gastos por categoría** | Barras apiladas de transacciones, cuotas y recurrentes, ordenadas de mayor a menor. Destaca el nombre de la categoría de mayor gasto y muestra el total de cada categoría en el tooltip. Agrupa los registros sin categoría en «Sin categoría». |
| **Mayores gastos** | Pastel de hasta diez porciones para los gastos con importe positivo. El tooltip y la lista muestran descripción, categoría e importe. |
| **Mayores ingresos** | Pastel de hasta diez porciones para los ingresos con importe positivo, incluido el cashback cuando corresponde. Presenta el mismo detalle que el pastel de gastos. |
| **Gastos por método de pago** | Barras ordenadas por importe. Cada tarjeta de crédito, débito o vales con gasto aparece por su nombre. Efectivo, transferencia y los demás métodos aparecen por separado. |
| **Ingresos por método de pago** | Barras ordenadas por importe. Las tarjetas se agrupan en crédito, débito y vales. El cashback cuenta en el tipo de la tarjeta asociada. Los demás métodos aparecen por separado. |

Si hay más de diez movimientos, cada pastel muestra los nueve mayores y una última porción **Otros** con la suma y el conteo de todos los restantes.

**Cómo se asignan los importes al mes y al día**

- Los gastos de transacciones y el cashback de una tarjeta con corte de crédito pertenecen al periodo que va del día posterior al corte anterior al corte actual, inclusive. Con corte el 7, una compra del 25 de octubre entra en noviembre y aparece el 25 de octubre. La gráfica diaria usa la fecha registrada de cada transacción y cashback.
- Cada plazo aporta la **cuota mensual** en el día de compra que corresponda a ese periodo. Si la primera cuota pasó al siguiente corte, el día de compra se proyecta sobre el mes anterior al corte seleccionado. El día se ajusta al último de los meses más cortos o al inicio del periodo si el ajuste cae antes de ese inicio.
- Los recurrentes activos, incluidos los pendientes, cuentan en el mes que tienen asignado. Los gastos recurrentes con tarjeta de crédito y corte aparecen el día de corte. Los demás usan el día programado, ajustado al último del mes si hace falta. Marcar como pagado o recibido no cambia esa fecha. Los recurrentes sin corte ni día programado cuentan en los desgloses mensuales.
- Analíticas excluye los cargos generados al trasladar un saldo de tarjeta para evitar contar dos veces la compra original. El cashback cuenta como ingreso.

### PWA

`BaseLayout.astro` enlaza `public/site.webmanifest` y el icono de Apple. El color del navegador sigue el tema. El manifiesto usa `display: browser`. El proyecto no incluye un service worker ni ofrece acceso sin conexión.

### Accesibilidad

- El resumen de Pagos recurrentes separa las plantillas, los registros, los conteos y los saldos por moneda. Si hay varias monedas, puedes cambiar entre ellas. El mes visible identifica los datos cargados. Si falla la consulta, puedes reintentarla antes de modificar registros.
- Las tablas de Transacciones, Plazos, Cashback, Despensa, Tarjetas, Categorías, Métodos de pago y Pagos recurrentes muestran cada registro con etiquetas y acciones táctiles en móvil. Los formularios se abren desde abajo y mantienen visible el botón de cierre.
- Plazos separa el saldo restante por moneda y muestra el mes de los datos. En Tarjetas, el desglose del adeudo se abre con un toque o con el teclado. Las notas se pueden leer completas sin editarlas.
- El pie de la portada agrupa perfiles del autor, enlaces rápidos, recursos y un enlace destacado a la [GNU General Public License v3.0](https://github.com/marcvspt/open-prp/blob/master/LICENSE) del repositorio. La sección de preguntas frecuentes explica dónde se guardan los datos.

- En móvil, la portada y la aplicación comparten una cabecera con el botón «Menú». El panel se abre desde la derecha y permite recorrer los enlaces y preferencias con el teclado. Se cierra con Escape, el botón de cierre o al tocar fuera. El cambio de idioma conserva la sección enlazada, la ruta y los filtros.
- `:focus-visible` global en `global.css`.
- Iconos decorativos: `aria-hidden="true"`.
- Navegación, inputs, botones sin texto visible: `aria-label`.
- Modales: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Escape.
- Select/MultiSelect: `role="combobox"`, `aria-activedescendant`, prop `ariaLabel`.
- DataTable: prop `ariaLabel`.
- Labels/inputs vinculados con `htmlFor`/`id`.

En la aplicación, «Ver datos» abre una tabla de actividad diaria, gastos por categoría o importes por método de pago según la gráfica y la moneda seleccionadas. Los gráficos circulares incluyen una lista. La portada y la aplicación ofrecen un enlace para saltar al contenido con el teclado y respetan la preferencia de movimiento reducido.

En móvil, el selector abrevia el mes y conserva los nombres completos en la lista. El historial de tarjetas muestra cada registro con sus etiquetas. Al cambiar filtros, las tablas mantienen visibles los resultados anteriores y bloquean sus acciones durante la carga.

## Base de datos

En Turso crea una base de desarrollo y un token para esa base. Guarda ambos valores en el archivo privado de desarrollo. Comprueba la URL contra la base seleccionada en Turso antes de escribir.

### Conexión (`src/lib/server/db/client.ts`)

```ts
getDb() → cliente singleton @libsql/client/web
```

### Helpers (`src/lib/server/db/utils.ts`)

- `nextSeq("table")` → `COALESCE(MAX(seq), 0) + 1`
- `scopedFindById`, `scopedDelete`, `insertRow`, `applyUpdate`, `now`, `SqlValue`

### Schema (`db/schemas/`)

Los 14 archivos crean las tablas e índices ausentes con `IF NOT EXISTS`. Las tablas existentes conservan su estructura y sus datos.

| # | Archivo | Tablas |
|---|---|---|
| 01 | `01-users.sql` | `users` |
| 02 | `02-cards.sql` | `cards` |
| 03 | `03-categories.sql` | `categories` |
| 04 | `04-installments.sql` | `installments` |
| 05 | `05-transactions.sql` | `transactions` |
| 06 | `06-pantry.sql` | `pantry_items` |
| 07 | `07-notes.sql` | `notes`, `note_tags`, `notes_tags` |
| 08 | `08-events.sql` | `events` |
| 09 | `09-recurring-payments.sql` | `recurring_payments`, `recurring_payment_monthly` |
| 10 | `10-cashback.sql` | `cashback` |
| 11 | `11-shopping.sql` | `shopping_lists`, `shopping_items` |
| 12 | `12-tasks.sql` | `tasks` |
| 13 | `13-payment-methods.sql` | `payment_methods` |
| 14 | `14-card-monthly.sql` | `card_monthly` |

**Cambios en producción**: entregar al usuario el SQL de migración (`ALTER TABLE`, `CREATE INDEX`) **y** actualizar el `.sql` correspondiente en `db/schemas/` reflejando el esquema final.

### Seed (`db/seed.js`)

El propietario ejecuta `pnpm run db:seed:dev --dry-run` y, tras confirmar el destino, `pnpm run db:seed:dev`. En producción corresponden `pnpm run db:seed:prod --dry-run` y `pnpm run db:seed:prod`. Node necesita el archivo del destino incluso para mostrar la ayuda con `--help`.

[package.json](package.json) carga `.env.development` y `.env.production` respectivamente con `node --env-file`. No pases rutas al invocar los comandos. Si la URL o el token de Turso del proceso difieren del archivo, la semilla se detiene. Exige una URL remota `libsql://` o `https://` sin credenciales y un token no vacío. La simulación comprueba esos valores y los insumos locales sin crear cliente, ejecutar SQL ni verificar permisos. El nombre del archivo no acredita la identidad de la base.

Sin `--dry-run`, se aplica cada archivo completo en orden 01–14 y luego el catálogo en un lote de escritura. Un error detiene el proceso con salida no exitosa. Los esquemas anteriores pueden haber quedado aplicados. Corrige la causa antes de repetir. Solo se agregan nombres globales ausentes (`user_id IS NULL` y `type = 'global'`), sin modificar IDs, secuencias ni registros personales. Las migraciones se gestionan aparte.

La categoría general «Salud» (`health`, 🏥) está disponible en Despensa, Transacciones, Eventos y Plazos.

El catálogo incluye 3 métodos de pago globales (payroll, transfer, cash) y 31 categorías predefinidas en 6 secciones (pantry, tasks, transactions, installments, recurring-payments, events). La categoría general «Ropa» (`clothing`) está disponible en Transacciones y Plazos. «Mascotas» (`pets`, 🐾) está disponible en Despensa, Transacciones, Plazos y Pagos recurrentes. «Condimentos» (`seasonings`, 🧂) está disponible únicamente en Despensa.

«Regalos» está disponible en Transacciones y Plazos. «Préstamo» aparece en ambas secciones y en Pagos recurrentes. «Higiene» está disponible en Despensa y Transacciones. Transacciones, Plazos y Despensa permiten filtrar por «Sin categoría» (`category_id=uncategorized`).

## API e integraciones

### API REST

#### Factories (`src/lib/server/api-routes.ts`)

- **`createIdRoutes(repo, { get?, patch?, put?, delete?, notFoundCode?, validateUpdate? })`** → handlers `GET`/`PATCH`/`PUT`/`DELETE` para `/api/*/[id]`. `repo` debe exponer `findById`/`update`/`delete` (scope por `userId`). Variantes: `{ get: false }` (payment-methods), `{ patch: false }` (pantry), `{ patch: false, notFoundCode: "not-found" }` (recurring-payments).
- **`createIndexRoutes(repo, { buildFilter?, validateCreate?, usePreferredCurrency? })`** → handlers `GET`/`POST` para `/api/*/`. `buildFilter(params, context)` construye el filtro del repo; `validateCreate(body, userId)` devuelve `ApiErrorCode | null` directamente o mediante una promesa. Sin `buildFilter`, el GET llama `findAll(uid)` (payment-methods, recurring-payments, cards).

Uso: `export const { GET, PATCH, PUT, DELETE } = createIdRoutes(new XRepository())`. Astro resuelve los handlers leyendo `mod[method]`.

Todos los handlers de factory están envueltos en `withErrorHandling` y leen el body con `readJsonBody` (body inválido → `400 "invalid-body"`), con cast `as unknown as U`/`C` a los inputs tipados del repo.

#### Rutas custom (sin factory)

`categories/index.ts` (409 por nombre duplicado), `pantry/index.ts` (default `category_id`), `recurring-payment-monthly/index.ts` (by month, PATCH/DELETE por query param), `card-monthly/*` (cálculo, pagos y consultas de estados), `notes/tags/*`, `pantry/categories/*`, `users/currency.ts`, `users/created-at.ts`, `shopping/toggle.ts`, `tasks/toggle.ts`, `shopping/lists/[id]/complete.ts`, `recurring-payments/[id]/monthly.ts`. Las rutas usan `withErrorHandling` y las que reciben JSON usan `readJsonBody`.

#### Endpoints especiales

| Ruta | Acción |
|---|---|
| `GET /api/health` | Comprueba la disponibilidad de la base y devuelve 503 si falla |
| `GET /api/installments/summary?month=YYYY-MM` | Plazos vigentes de un mes disponible |
| `GET /api/card-monthly?month=YYYY-MM` | Estados del mes del usuario autenticado |
| `GET /api/recurring-payment-monthly/history` | Historial de recurrentes con filtro opcional de mes |
| `POST /api/card-monthly/calculate` | Calcula la deuda de una tarjeta de crédito propia y guarda el estado abierto |
| `POST /api/card-monthly/pay` | Registra el pago y el remanente del siguiente corte en la misma transacción |
| `GET /api/card-monthly/history` | Historial de pagos de tarjetas |
| `POST /api/recurring-payments/[id]/monthly` | Upsert snapshot mensual |
| `GET/PATCH/DELETE /api/recurring-payment-monthly` | Snapshots por mes (`?month=`) |
| `POST /api/shopping/toggle` | Toggle check de item |
| `POST /api/tasks/toggle` | Toggle completado de tarea |
| `GET/POST /api/shopping/lists` | Listas de compras |
| `PATCH/DELETE /api/shopping/lists/[id]` | Renombrar / eliminar lista |
| `POST /api/shopping/lists/[id]/complete` | Finalizar lista |
| `GET/PUT /api/users/currency` | Preferencia de moneda |
| `GET /api/users/created-at` | Fecha de alta del usuario |

#### Helpers (`src/lib/server/api-helpers.ts`)

- `jsonResponse(data, status?)` — respuesta JSON estándar `{ success, data }`
- `errorResponse(code, status?, params?)` — error JSON `{ success: false, error: ApiErrorCode, params? }`; el cliente localiza el mensaje
- `requireUserId(context)` — extrae `locals.userId` o devuelve `Response` 401
- `getSearchParams(context)` — query params tipados
- `parsePageParams(url)` — `page`/`pageSize` con clamps
- `parseBoolParam(value)` — `?x=true|false` → `boolean | undefined`
- `getDateRange(params, createdAt)` — ventana "Último año" (ver [filtro de mes](#filtro-de-mes))
- `withErrorHandling(handler)` — envuelve un `APIRoute`; cualquier throw → JSON `500 "internal-error"` con `console.error` (en vez del HTML 500 de Astro)
- `readJsonBody(context)` — parsea el body como objeto; `Record<string, unknown> | null` si malformed/array/primitive

### Manejo de errores

- **API**: los handlers CRUD usan `withErrorHandling` y `readJsonBody` (400 `invalid-body`); el cálculo de tarjetas y health tienen su propio catch JSON. Los errores inesperados devuelven códigos estables y no exponen el mensaje interno de una excepción.
- **API en cliente**: `src/lib/ui/api-client.ts` centraliza todas las peticiones JSON. `apiFetch<T>` valida HTTP y el envelope `{ success, data, error, params? }`; `apiData<T>` devuelve su `data` y `fetchList<T>` acepta listas simples o paginadas. Los fallos lanzan `ApiError` con `kind`, `status`, `code` y `params`; `apiErrorMessage(error, t)` resuelve `t.error.api[code]` en el idioma activo. Categorías duplicadas usan `category-exists` y `{ name }`, conservando el texto del usuario. Códigos desconocidos usan un mensaje de respaldo traducido. No valida los campos de cada dominio en tiempo de ejecución.
- **Cancelación y errores**: las consultas aceptan `AbortSignal`, conservan los datos anteriores ante fallos y descartan respuestas canceladas. Historiales, pagos recurrentes, tarjetas, compras y modales muestran errores con `role="alert"`; la moneda solo cambia tras guardar en la API. No convertir fallos en listas vacías ni reintentar mutaciones automáticamente. El pago y su remanente se guardan en una misma transacción.
- **Refresco SSR**: el `fetch` de `src/lib/ui/data-refresh.ts` sigue separado porque recibe fragmentos HTML, no el envelope JSON de la API.
- **Hooks**: `useFilteredData` devuelve `error` (string) que los `*Filterable` muestran como banner `role="alert"`. Nunca silenciar errores de fetch.
- **React**: `ErrorBoundary` en `src/components/ui/`.
- **Confirmación de borrado**: `ConfirmDelete` (sin `confirm()` nativo). Errores de formulario inline con `role="alert"`.

`rate-limiter-flexible` cuenta las escrituras autenticadas de la API por usuario, método y patrón de ruta. `RATE_LIMIT_POINTS` y `RATE_LIMIT_DURATION` aceptan enteros positivos. Al superar el límite, la API devuelve HTTP 429 y `Retry-After` en segundos. Se excluyen las lecturas y el cálculo automático de tarjetas. Cada instancia de Netlify mantiene su propio contador en memoria y lo pierde al reiniciarse.

## Seguridad y privacidad

Portada, login, menú privado y errores enlazan directamente a `#terms`, `#privacy` y `#cookies` de `/es/legal/` y `/en/legal/`. El HTML se prerenderiza sin sesión, con `noindex`, sin canónica ni alternates SEO y fuera del sitemap. El selector legal conserva solo esos fragmentos. [Inventario y fecha](src/lib/legal.ts) y [matriz de evidencia y bloqueos](docs/legal.md).

El cliente de Clerk se inicia en login y app. El servidor vincula la identidad con un perfil en Turso, donde se guardan la moneda y los registros. El cierre de sesión y la baja de identidad no eliminan el historial local. Eliminar una recurrencia conserva los meses hasta el actual y los pagados. El navegador recuerda el tema al elegirlo y Astro restaura posiciones de lectura. Las gráficas resumen datos de la cuenta.

Antes de publicar, sustituye el alias y el contacto provisional de LinkedIn configurando `PRIVACY_CONTACT` en `src/lib/site.ts` con la identidad legal, el país y un correo público atendido. Revisa en ambos diccionarios `legal.privacy` y `legal.cookies` según las bases jurídicas, los plazos reales (incluidos registros y copias), las regiones, las garantías de transferencia y el procedimiento para borrar datos en Clerk y Turso por separado.

La telemetría del cliente Clerk está desactivada. Comprueba en un navegador limpio las solicitudes, cookies y almacenamiento antes y después de iniciar sesión, también en la portada. Si el despliegue añade tecnologías que requieren consentimiento, bloquéalas hasta obtenerlo y permite rechazarlas y retirar el permiso.

Los endpoints privados exigen sesión de Clerk (401 sin usuario). Los repositorios restringen las operaciones por `userId`. Guarda los secretos en el servidor y excluye credenciales y datos personales de capturas, registros y commits. Git ignora `.env*` salvo [`.env.example`](.env.example).

<a id="sitemap-y-rastreo"></a>

## SEO y rastreo

Con `SITE_URL`, Astro usa ese origen para `site` y genera el sitemap con `@astrojs/sitemap`. `BaseLayout.astro` enlaza `/sitemap-index.xml` y `robots.txt` lo anuncia. Sin la variable, ambas portadas declaran `noindex` y omiten canónicas, `hreflang`, Open Graph, Twitter Cards y JSON-LD. Tampoco se genera ni se enlaza el sitemap.

La portada incluye un resumen mensual de ejemplo renderizado en Astro con datos ficticios, funciones y preguntas frecuentes. Las imágenes para compartir `public/social-es.png` y `public/social-en.png` (1200 × 630) se usan en Open Graph y Twitter Cards. El JSON-LD describe el sitio y la aplicación web. El manifiesto y los iconos móviles se sirven desde `public/`.

Con `SITE_URL`, el sitemap incluye las dos landings prerenderizadas, `/es` y `/en`. Cada una publica un título, una descripción y metadatos Open Graph localizados, así como su canónica y enlaces `hreflang` a ambas versiones. La app y el login declaran `noindex`. Al añadir contenido público revisa el filtro del sitemap en `astro.config.mjs`.

Las rutas inexistentes muestran una página propia de Open PRP con HTTP 404, `noindex` y un enlace al inicio en el idioma de la ruta.

`robots.txt` permite el rastreo con `Allow: /` en ambos modos. Actualmente no hay feed RSS ni integración `@astrojs/rss`.

<a id="pruebas"></a>

## Verificación

Antes del push, ejecuta desde la raíz los mismos comandos que usa GitHub Actions.

```sh
pnpm run ci
pnpm run security
```

`test`, `test:site`, `ci` y `security` usan `node --env-file=scripts/checks/test.env`. Este archivo versionado define `NODE_ENV=test` por defecto y no debe contener secretos. Las variables del proceso tienen prioridad.

`ci` se detiene en el primer error. El último build deja en `dist/` un origen y una clave pública ficticios. Vuelve a compilar con tu configuración antes de publicar. La prueba de la semilla usa archivos temporales ficticios, un cliente simulado y libSQL en memoria.

`security` comprueba Docker y devuelve un código distinto de cero si falla algún análisis. Puedes repetir uno con `pnpm run security audit`, `pnpm run security bearer` o `pnpm run security trufflehog`. Solo audit funciona sin Docker. Si el motor no responde, inicia Docker Desktop o Docker Engine y revisa `docker info`.

Bearer analiza una copia temporal de archivos de trabajo, incluidos los nuevos que Git no ignora. TruffleHog revisa **solo commits**. Ejecútalo después del commit y antes del push. En local parte de la rama de seguimiento si apunta a un antecesor distinto de HEAD. En GitHub usa la base del push o pull request. Sin una base válida y distinta, revisa todo el historial disponible.

`node:test` carga `tests/helpers/register-aliases.mjs` para resolver `@/`. `tests/unit/` cubre lógica aislada y `tests/integration/` comprueba moneda, límites de escritura y persistencia en libSQL `:memory:` con cuentas ficticias. Estas pruebas funcionan sin red, credenciales ni `dist/`.

CI prueba dos compilaciones, una sin `SITE_URL` que verifica `noindex` y la ausencia de metadatos de dominio y sitemap, y otra con un origen ficticio. Con `SITE_URL`, después de `pnpm run build`, ejecuta `pnpm run test:site` (`tests/site/`) para revisar en `dist/` el idioma, el encabezado principal, el enlace de salto, las URL canónicas y alternativas y las imágenes sociales de ambas portadas. También comprueba que `robots.txt` anuncie el sitemap y que este solo incluya las dos portadas. Valida además los destinos de las anclas, los identificadores únicos, los datos estructurados y el texto alternativo y las dimensiones de las imágenes sociales.

En cada push y pull request, [Integridad del sitio](.github/workflows/ci.yml) instala con el lockfile congelado, ejecuta las pruebas, compila con una clave pública ficticia de Clerk y revisa el sitio generado. `pnpm run check` queda fuera de CI hasta validar `astro check` con TypeScript 7. [Seguridad](.github/workflows/security.yml) ejecuta `pnpm audit --audit-level high`, Bearer y TruffleHog. La búsqueda de secretos omite la verificación en línea.

### Validaciones pendientes

- [ ] Evaluar el traslado de `@types/react` y `@types/react-dom` de `dependencies` a `devDependencies` junto con la actualización del lockfile y la instalación por el propietario.
- [ ] Auditar las portadas en español e inglés con Lighthouse y axe en móvil y escritorio. Revisar el contraste, las etiquetas accesibles y el rendimiento.
- [ ] Iniciar sesión con una cuenta de prueba y comprobar que el Dashboard carga y permite cambiar de mes sin errores.
- [ ] Usar registros ficticios para crear, consultar, editar y eliminar datos desde la app. Comprobar que los cambios persisten al recargar y que cancelar un modal conserva los datos.
- [ ] Ejecutar `pnpm run check` cuando `astro check` sea compatible con TypeScript 7 y revisar los diagnósticos antes de incorporarlo a CI.

## Despliegue

- Build: `pnpm run build` → `dist/`.
- Adapter: `@astrojs/netlify` (serverless functions).
- `@libsql/client/web` compatible con Netlify Functions.
- Origen de producción (`SITE_URL`) recomendado para Open PRP en su dominio actual, `https://oprp.marcvspt.tech`.

Selecciona Node 26 para el build en Netlify. Configura las variables de build y de Functions en Netlify por separado. El despliegue no ejecuta la semilla.

## Solución de problemas

- **Falta el sitemap o falla la prueba del sitio.** Revisa el origen exportado en `SITE_URL` y repite el build y la prueba en la misma terminal.
- **La semilla rechaza la configuración.** Revisa la lectura del archivo del destino, la URL y el token. Repite con `--dry-run`.
- **La app devuelve 503.** Revisa los secretos de servidor y la disponibilidad de Turso. Reintenta la lectura desde el aviso de la app.

## Colaboración

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para preparar cambios y [AGENTS.md](AGENTS.md) para trabajar con agentes.

## Licencia

[GNU General Public License v3.0 only (GPL-3.0-only)](LICENSE)
