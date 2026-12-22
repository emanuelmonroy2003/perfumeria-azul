# Perfumería Azul — tienda de fragancias

Tienda online editorial para **Perfumería Azul**, creada a partir de la base Next.js de S&E Piel Bonita y rediseñada por completo con el logotipo proporcionado. Incluye catálogo gestionable, inventario por presentación, pedidos persistentes, panel administrativo seguro y checkout asistido por WhatsApp.

**Demo pública:** [perfumeria-azul.vercel.app](https://perfumeria-azul.vercel.app)  
**Repositorio:** [github.com/emanuelmonroy2003/perfumeria-azul](https://github.com/emanuelmonroy2003/perfumeria-azul)  
**Administración:** [perfumeria-azul.vercel.app/admin](https://perfumeria-azul.vercel.app/admin)

## Funcionalidades

- **Inicio editorial** con el logotipo original, frasco Azul Nº 01 y dirección de arte marfil, azul tinta y oro viejo.
- **Colección dinámica** cargada desde Vercel Blob: filtros por familia, búsqueda por nombre o nota, orden por precio y fichas con pirámide olfativa.
- **Test “Encuentra tu aroma”** de tres preguntas con recomendación personalizada.
- **Bolsa persistente** en `localStorage` y validación de stock.
- **Pedidos reales** registrados en el servidor con código `AZ-AAMMDD-XXXX`. El precio y el total se calculan en el servidor; el navegador no puede alterarlos.
- **WhatsApp configurable desde el panel**: el cliente recibe un enlace `wa.me` con el resumen del pedido. Si no hay número configurado, puede elegir el contacto dentro de WhatsApp.
- **Panel `/admin`** protegido con contraseña: resumen de ventas y stock, alta/edición/ocultado/eliminación de productos, carga de imágenes, pedidos y ajustes de la tienda.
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
| `ADMIN_PASSWORD_HASH` | Hash `scrypt:<salt>:<derived>` de la contraseña administrativa. Nunca guardes la contraseña en el repositorio. |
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

Después actualiza `ADMIN_PASSWORD_HASH` en Vercel para Production, Preview y Development. No hay una contraseña por defecto en el código.

## Panel administrativo

Rutas principales:

| Sección | Qué permite |
| --- | --- |
| Resumen | Productos publicados, inventario total, pedidos pendientes, ventas confirmadas, pedidos recientes y stock bajo. |
| Productos | Crear, editar, ocultar/publicar y eliminar fragancias. Editar notas, presentaciones, precios, stock, colores, etiquetas, imagen y orden. |
| Pedidos | Ver datos de entrega y artículos; confirmar (descuenta stock), marcar entregado o cancelar (repone stock si estaba confirmado). |
| Ajustes | Número de WhatsApp que recibe los pedidos y tres mensajes de la barra de anuncios. |

### Seguridad

- `/admin` exige sesión; las rutas `/api/admin/*` responden `401` sin cookie válida.
- La sesión es una cookie HttpOnly, SameSite=Lax y firma HMAC-SHA256 con vencimiento de 8 horas; usa `Secure` cuando el sitio se sirve por HTTPS.
- La contraseña se verifica con `scrypt` y comparación en tiempo constante.
- El login limita intentos fallidos por IP en memoria de la función (8 intentos / 10 minutos) y aplica una pequeña espera. Los pedidos también tienen un límite básico antiabuso.
- Los pedidos y la configuración viven en un Blob **privado**; las fotos de productos en un Blob público.
- Las imágenes aceptan JPG, PNG, WebP o AVIF de hasta 4 MB y solo pueden subirse con sesión administrativa.
- Los totales y el stock se validan en el servidor al crear y confirmar pedidos.

> El panel está pensado para un único administrador. Si dos personas editan el catálogo al mismo tiempo, la última escritura prevalece. Para un equipo grande conviene migrar a una base transaccional con control de concurrencia.

## Arquitectura de datos

```text
Vercel Blob privado (AZUL_DATA_READ_WRITE_TOKEN)
├── data/catalog.json        Productos, presentaciones, precios, stock y orden
├── data/settings.json       WhatsApp y anuncios
└── orders/AZ-…json          Pedidos con snapshot de artículos y datos de entrega

Vercel Blob público (AZUL_MEDIA_READ_WRITE_TOKEN)
└── productos/…              Fotografías subidas desde el panel
```

- La portada se renderiza en el servidor leyendo el catálogo vigente. La lectura de Blob usa `cache: 0` y `fetchCache = "force-no-store"` para evitar datos obsoletos.
- Los archivos semilla de `lib/catalog.ts` solo se usan para la primera siembra del Blob o como respaldo si el almacenamiento no está disponible.
- La bolsa del cliente sigue viviendo en `localStorage`; los datos de entrega se envían al crear el pedido y se guardan en el Blob privado.
- No se procesan pagos en línea. La forma de pago, el envío y la disponibilidad se confirman por WhatsApp.

## Flujo de compra

1. El cliente elige una o varias fragancias y presentaciones.
2. Completa nombre, WhatsApp, ciudad, dirección y notas opcionales.
3. `POST /api/orders` valida productos activos y stock, calcula precios y total, y genera el pedido con estado `pending`.
4. La tienda muestra el código y un botón para abrir WhatsApp con el resumen listo para enviar.
5. En `/admin` → Pedidos, el equipo pulsa **Confirmar y descontar stock**. El pedido pasa a `confirmed` y el stock se reduce.
6. Al entregar se marca como `delivered`; si se cancela un pedido confirmado, las unidades vuelven al inventario.

## Estructura del proyecto

| Ruta | Descripción |
| --- | --- |
| `app/page.tsx` | Portada dinámica: lee catálogo y ajustes desde Blob |
| `app/admin/page.tsx` | Panel protegido (Server Component) |
| `app/admin/login/page.tsx` | Acceso administrativo |
| `app/api/admin/*` | Login, logout, catálogo, pedidos, ajustes y carga de imágenes |
| `app/api/orders/route.ts` | Creación y validación de pedidos públicos |
| `app/globals.css` | Sistema visual de la tienda |
| `app/admin/admin.css` | Sistema visual del panel |
| `components/Storefront.tsx` | Catálogo, bolsa, checkout y modal de producto |
| `components/AromaQuiz.tsx` | Test olfativo |
| `components/AdminDashboard.tsx` | Gestión de productos, pedidos y ajustes |
| `components/AdminLoginForm.tsx` | Formulario de acceso |
| `lib/catalog.ts` | Tipos, catálogo semilla y utilidades de formato |
| `lib/store.ts` | Acceso a Vercel Blob, validación, pedidos y stock |
| `lib/auth.ts` | Hash scrypt, firma y verificación de sesión |
| `scripts/hash-admin-password.mjs` | Utilidad para generar `ADMIN_PASSWORD_HASH` |
| `public/logo-azul*.png` | Logo original y versiones recortadas/claras |
| `public/products/*.svg` | Ilustraciones originales del catálogo inicial |
| `public/images/esencia-ambar.webp` | Fotografía editorial optimizada |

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
