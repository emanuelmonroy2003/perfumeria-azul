# Perfumería Azul — tienda de fragancias

Tienda online editorial para **Perfumería Azul**, creada a partir de la base Next.js de S&E Piel Bonita y rediseñada por completo con el logotipo proporcionado. Incluye catálogo gestionable, inventario por presentación, pedidos persistentes, panel administrativo seguro y checkout asistido por WhatsApp.

**Demo pública:** [perfumeria-azul.vercel.app](https://perfumeria-azul.vercel.app)  
**Repositorio:** [github.com/emanuelmonroy2003/perfumeria-azul](https://github.com/emanuelmonroy2003/perfumeria-azul)  
**Administración:** [perfumeria-azul.vercel.app/admin](https://perfumeria-azul.vercel.app/admin)

## Funcionalidades

- **Inicio editorial** con el logotipo original, frasco Azul Nº 01 y dirección de arte marfil, azul tinta y oro viejo.
- **Colección dinámica** cargada desde Vercel Blob: filtros por familia, **categorías y subcategorías administrables**, búsqueda por nombre o nota, orden por precio y fichas con pirámide olfativa.
- **Test “Encuentra tu aroma”** de tres preguntas con recomendación personalizada.
- **Bolsa persistente** en `localStorage` y validación de stock.
- **Pedidos reales** registrados en el servidor con código `AZ-AAMMDD-XXXX`. El precio y el total se calculan en el servidor; el navegador no puede alterarlos.
- **WhatsApp configurable desde el panel**: el cliente recibe un enlace `wa.me` con el resumen del pedido. Si no hay número configurado, puede elegir el contacto dentro de WhatsApp.
- **Panel `/admin`** protegido con contraseña: resumen, pedidos, clientes/cartera, informes, productos, categorías, compras y ajustes.
- **Clientes y cartera:** ficha por cliente, compras acumuladas, abonos parciales o totales, saldo pendiente, cuentas de cobro, formas de pago, edades de cartera y estado de cuenta.
- **Informe de reportes:** períodos rápidos y **rango personalizado Desde/Hasta**; ventas confirmadas, cobros, cartera, ticket promedio, costo de ventas, ganancia bruta estimada, margen, productos más vendidos y detalle de pagos.
- **Categorías y subcategorías:** árbol de clasificación propio con alta, edición y eliminación protegida; cada producto se asigna desde su editor y la tienda filtra por ambos niveles.
- **Compras y proveedores:** borradores con varias presentaciones, confirmación que suma stock y actualiza el costo, reversión que restaura existencias y costo anterior cuando corresponde, e informe de compras confirmadas por proveedor.
- **Inventario**: confirmar un pedido descuenta las unidades de la presentación elegida; cancelar un pedido confirmado las repone.
- **Diseño responsive** en tienda y panel; navegación móvil, modales y foco visible.
- **Páginas legales** base: privacidad, términos y condiciones, cambios y devoluciones.
- **SEO técnico**: Open Graph, favicon, iconos, manifest, robots y sitemap.

## Importante antes de vender

Los nombres de las fragancias, precios, notas, stock, descripciones e ilustraciones iniciales son una **propuesta de lanzamiento**. Ya no necesitas tocar código para cambiarlos: entra a `/admin` → Productos y reemplázalos por el catálogo real de Perfumería Azul.

Antes de recibir pedidos comerciales:

1. Configura el número real de WhatsApp en `/admin` → Ajustes.
2. Reemplaza el catálogo de ejemplo por productos, precios, stock y fotos reales.
3. Revisa las páginas legales con un profesional.
4. Cambia la contraseña administrativa inicial y guárdala en un gestor de contraseñas.

No se reutilizó la base de datos de S&E Piel Bonita ni se modificaron sus datos. El proyecto es independiente y no tiene dependencias de Supabase.

## Tecnología

- [Next.js 14](https://nextjs.org/) (App Router) + React 18 + TypeScript
- [Vercel Blob](https://vercel.com/docs/vercel-blob) para datos privados y fotos públicas
- Autenticación propia con `scrypt` + cookie de sesión HMAC HttpOnly
- `lucide-react` para iconografía
- CSS propio, sin framework de UI
- Fuentes autoalojadas: Cormorant Garamond y Manrope (SIL Open Font License)
- Ilustraciones SVG originales para el catálogo inicial

## Ejecutar en local

Requisitos: Node.js 22 o superior y pnpm (o npm). El SDK de Vercel Blob 3 requiere Node 22+.

```bash
pnpm install
vercel link
vercel env pull .env.local --environment development
pnpm dev
```

Abre `http://localhost:3000`. El panel está en `http://localhost:3000/admin`.

Si todavía no tienes los almacenes conectados, la portada usa el catálogo semilla y el panel muestra un aviso; para guardar cambios necesitas las variables de Blob.

Comprobaciones:

```bash
pnpm typecheck
pnpm build
pnpm start
```

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL pública absoluta para metadatos, Open Graph, robots y sitemap. En producción: `https://perfumeria-azul.vercel.app`. |
| `AZUL_DATA_READ_WRITE_TOKEN` | Token del Blob privado. Lo inyecta Vercel al conectar el almacén `azul-datos` con el prefijo `AZUL_DATA`. |
| `AZUL_MEDIA_READ_WRITE_TOKEN` | Token del Blob público de imágenes. Lo inyecta Vercel al conectar `azul-imagenes` con el prefijo `AZUL_MEDIA`. |
| `ADMIN_USERNAME` | Usuario inicial que se copia al registro privado de usuarios al crear la primera cuenta administrativa. |
| `ADMIN_PASSWORD_HASH` | Hash `scrypt:<salt>:<derived>` de la contraseña inicial. Se copia al registro privado de usuarios durante el primer acceso; nunca guardes la contraseña en el repositorio. |
| `ADMIN_SESSION_SECRET` | Secreto aleatorio de al menos 32 caracteres para firmar la cookie de sesión. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Opcional y heredado. Solo se usa como número inicial si aún no existe configuración guardada. El número operativo se gestiona desde `/admin` → Ajustes. |

Las variables `NEXT_PUBLIC_*` se incorporan en tiempo de compilación. La configuración de WhatsApp, el catálogo y los anuncios se leen dinámicamente y se aplican al recargar la tienda, sin necesidad de redesplegar.

### Generar o cambiar la contraseña administrativa

```bash
pnpm admin:hash
```

Sin `ADMIN_NEW_PASSWORD`, el script genera una contraseña aleatoria, la muestra una vez y produce el valor `ADMIN_PASSWORD_HASH`. También puedes usar una contraseña propia sin dejarla en el historial:

```powershell
$env:ADMIN_NEW_PASSWORD = "una-contraseña-larga-y-única"
pnpm admin:hash
Remove-Item Env:ADMIN_NEW_PASSWORD
```

Configura `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` y `ADMIN_SESSION_SECRET` en Vercel. En el primer acceso, el usuario y su hash se guardan en la lista privada de usuarios del almacén de datos; `ADMIN_USERNAME` y `ADMIN_PASSWORD_HASH` sirven solo para crear esa primera cuenta. No hay credenciales por defecto en el código.

## Panel administrativo

Rutas principales:

| Sección | Qué permite |
| --- | --- |
| Resumen | Productos publicados, inventario total, pedidos pendientes, ventas confirmadas, pedidos recientes y stock bajo. |
| Productos | Crear, editar, ocultar/publicar y eliminar fragancias. Editar notas, presentaciones, precios, **costo opcional**, stock, etiquetas, imagen, orden, **categoría y subcategoría**. |
| Categorías | Crear, editar y eliminar categorías y subcategorías. El borrado se bloquea si hay productos o subcategorías asociadas; mover una subcategoría mueve sus productos. |
| Compras | Registrar compras por proveedor con fecha, factura opcional, notas y varias presentaciones. Guardar borrador, editar, confirmar, revertir y eliminar solo borradores. |
| Pedidos | Ver datos de entrega y artículos; confirmar (descuenta stock), marcar entregado o cancelar (si no hay abonos; repone stock si estaba confirmado). |
| Clientes | Ficha e historial del cliente, cuentas por cobrar, registro y eliminación de abonos, medios de pago y estado de cuenta. |
| Informes | Ventas, cobros, cartera y **compras confirmadas** por rango de fechas personalizado; ganancia bruta, margen, proveedores y productos top. |
| Ajustes | WhatsApp, anuncios y **cuentas de cobro** (caja, Nequi, banco, tarjeta, otro). |

### Seguridad

- `/admin` exige sesión; las rutas `/api/admin/*` responden `401` sin cookie válida.
- La sesión es una cookie HttpOnly, SameSite=Lax y firma HMAC-SHA256 con vencimiento de 8 horas; usa `Secure` cuando el sitio se sirve por HTTPS.
- Los usuarios administrativos se guardan en la colección privada del almacén de datos; la contraseña se verifica con `scrypt` y comparación en tiempo constante.
- El login limita intentos fallidos por IP en memoria de la función (8 intentos / 10 minutos) y aplica una pequeña espera. Los pedidos también tienen un límite básico antiabuso.
- Los pedidos y la configuración viven en un Blob **privado**; las fotos de productos en un Blob público.
- Las imágenes aceptan JPG, PNG, WebP o AVIF de hasta 4 MB y solo pueden subirse con sesión administrativa.
- Los totales y el stock se validan en el servidor al crear y confirmar pedidos.

> La base privada usa **concurrencia optimista**: cada escritura incluye el ETag de la versión leída y, si otro proceso la modificó, se reintenta con los datos frescos. Esto protege abonos, stock y pedidos concurrentes sin necesitar otro proveedor. Para un catálogo masivo o varias décadas de historia conviene migrar a PostgreSQL.

## Arquitectura de datos

```text
Vercel Blob privado (AZUL_DATA_READ_WRITE_TOKEN)
└── data/database.json       Documento único con productos, ajustes, clientes,
                            pedidos, pagos (abonos), cuentas de cobro,
                            categorías, subcategorías y compras

Vercel Blob público (AZUL_MEDIA_READ_WRITE_TOKEN)
└── productos/…              Fotografías subidas desde el panel
```

- `data/database.json` se actualiza con `ifMatch` (ETag fuerte) y reintentos ante conflicto; cada operación —crear pedido, confirmar, abonar, eliminar pago, cambiar catálogo— es una escritura atómica del documento. La primera vez se migran automáticamente `data/catalog.json`, `data/settings.json` y los antiguos `orders/*.json`.
- La portada se renderiza en el servidor leyendo el catálogo vigente. La lectura de Blob usa `cache: 0` y `fetchCache = "force-no-store"` para evitar datos obsoletos. Vercel Blob puede tener un breve retraso de consistencia después de una escritura; la UI usa la respuesta de su propia operación y los refrescos se hacen contra el origen.
- Los archivos semilla de `lib/catalog.ts` solo se usan para la primera siembra del Blob o como respaldo si el almacenamiento no está disponible.
- La bolsa del cliente sigue viviendo en `localStorage`; al crear un pedido se guarda el cliente por teléfono, se vincula el pedido y se registra el abono solo cuando el administrador lo captura.
- No se procesan pagos en línea. La forma de pago, el envío y la disponibilidad se confirman por WhatsApp.
- La primera apertura sobre una base anterior crea la categoría semilla **Perfumería** con las cinco subcategorías de familias olfativas y asigna los productos existentes según su familia. Las migraciones no borran los archivos antiguos.

## Flujo de compras

1. En `/admin` → Categorías se crean los grupos y subgrupos; en Productos se asigna a cada fragancia su categoría y subcategoría. La tienda muestra esos filtros solo cuando hay productos activos en ellos.
2. En `/admin` → Compras pulsa **Nueva compra**, elige proveedor, fecha, factura y notas, y añade una o más presentaciones con cantidad y costo unitario.
3. **Guardar borrador** no modifica inventario ni costos. Un borrador puede editarse o eliminarse.
4. **Confirmar compra** suma las cantidades al stock y guarda el costo unitario como nuevo costo de cada presentación. Guarda el costo anterior para poder revertir.
5. **Revertir compra** solo se permite si hay stock suficiente para descontar lo recibido; restaura el stock y el costo anterior si este no fue reemplazado por una compra posterior. La compra vuelve a borrador y puede corregirse y confirmarse de nuevo.
6. Los informes incluyen las compras **confirmadas** cuya fecha de compra cae en el rango, agrupadas por proveedor. Son adquisiciones de inventario: no se contabilizan como gastos operativos.

## Flujo de compra

1. El cliente elige una o varias fragancias y presentaciones.
2. Completa nombre, WhatsApp, ciudad, dirección y notas opcionales.
3. `POST /api/orders` valida productos activos y stock, calcula precios y total, y genera el pedido con estado `pending`.
4. La tienda muestra el código y un botón para abrir WhatsApp con el resumen listo para enviar.
5. En `/admin` → Pedidos, el equipo pulsa **Confirmar y descontar stock**. El pedido pasa a `confirmed` y el stock se reduce.
6. En `/admin` → Clientes puede registrar abonos sobre pedidos confirmados o entregados. Cada abono queda asociado a una cuenta/caja y un método de pago.
7. El informe permite elegir un período rápido o un rango **Desde/Hasta** y recalcula ventas, cobros, cartera y ganancias. La cartera por antigüedad se muestra siempre al día de hoy.
8. Al entregar se marca como `delivered`; si se cancela un pedido confirmado sin abonos, las unidades vuelven al inventario. Primero deben eliminarse los abonos registrados.

## Estructura del proyecto

| Ruta | Descripción |
| --- | --- |
| `app/page.tsx` | Portada dinámica: lee catálogo y ajustes desde Blob |
| `app/admin/page.tsx` | Panel protegido (Server Component) |
| `app/admin/login/page.tsx` | Acceso administrativo |
| `app/api/admin/*` | Login, logout, catálogo, pedidos, clientes, cuentas de cobro, pagos, categorías, subcategorías, compras, informes, ajustes y carga de imágenes |
| `app/api/orders/route.ts` | Creación y validación de pedidos públicos |
| `app/globals.css` | Sistema visual de la tienda |
| `app/admin/admin.css` | Sistema visual del panel |
| `components/Storefront.tsx` | Catálogo, bolsa, checkout y modal de producto |
| `components/AromaQuiz.tsx` | Test olfativo |
| `components/AdminDashboard.tsx` | Resumen, productos, pedidos, ajustes, cuentas de cobro y navegación de módulos |
| `components/AdminCustomersPanel.tsx` | Clientes, cartera, estado de cuenta y abonos |
| `components/AdminReportsPanel.tsx` | Informe con períodos rápidos y rango personalizado |
| `components/AdminCategoriesPanel.tsx` | Gestor de categorías y subcategorías |
| `components/AdminPurchasesPanel.tsx` | Compras, proveedores, borradores, confirmación y reversión |
| `components/AdminLoginForm.tsx` | Formulario de acceso |
| `lib/catalog.ts` | Tipos, catálogo semilla y utilidades de formato |
| `lib/store.ts` | Base única en Blob con concurrencia optimista, pedidos, clientes, pagos, categorías, compras, stock e informes |
| `lib/auth.ts` | Hash scrypt, firma y verificación de sesión |
| `scripts/hash-admin-password.mjs` | Utilidad para generar `ADMIN_PASSWORD_HASH` |
| `public/logo-azul*.png` | Logo original y versiones recortadas/claras |
| `public/products/*.svg` | Ilustraciones originales del catálogo inicial |
| `public/images/esencia-ambar.webp` | Fotografía editorial optimizada |

## Alcance actual y siguientes fases

Ya están implementadas las prioridades 1 y 2, además de categorías/subcategorías y compras:

- Clientes y cartera con abonos, cuentas de cobro, eliminación de pagos y estado de cuenta.
- Informe comercial con fechas rápidas y rango personalizado, costo de ventas y ganancia bruta a partir del costo por presentación.
- Gestor de categorías y subcategorías con filtros de tienda.
- Compras a proveedores con borrador, confirmación, reversión y actualización de stock/costo. El informe incluye compras confirmadas del período.

Siguen pendientes las fases posteriores del roadmap:

- Registro de gastos operativos y kardex/movimientos de inventario: la ganancia sigue siendo bruta y no descuenta gastos de operación.
- Edición de pedidos, descuentos, venta manual y recibos imprimibles.
- Colores con stock, galería múltiple, recorte de imágenes, combos dinámicos y campos fiscales del checkout.

## Diseño

La paleta parte del azul profundo del logotipo original y lo combina con marfil, azul tinta, azul empolvado y oro viejo. La tipografía serif de alto contraste aporta el tono editorial de perfumería y Manrope mantiene clara la interfaz.

Las ilustraciones de producto son SVG originales del proyecto. La fotografía editorial de ambiente (`public/images/esencia-ambar.webp`) proviene de Unsplash y se usa bajo la licencia de Unsplash.

## Despliegue

El proyecto está conectado a GitHub y a Vercel: cada push a `main` genera un despliegue de producción. El framework configurado en Vercel es Next.js.

Almacenes conectados al proyecto de Vercel:

- `azul-datos` — Blob privado, prefijo de variables `AZUL_DATA`.
- `azul-imagenes` — Blob público, prefijo de variables `AZUL_MEDIA`.

El repositorio no contiene tokens, contraseñas ni archivos `.env.local`. Las credenciales se configuran como variables de entorno en Vercel.

Para publicar manualmente desde la CLI:

```bash
vercel --prod
```

---

Hecho con esencia para **Perfumería Azul**.
