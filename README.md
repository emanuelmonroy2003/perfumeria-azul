# Perfumería Azul — tienda de fragancias

Tienda online editorial para **Perfumería Azul**, creada a partir de la base Next.js de S&E Piel Bonita y rediseñada por completo con el logotipo proporcionado. El proyecto fue refactorizado para perfumería: nueva identidad visual, catálogo propio, experiencia de descubrimiento olfativo, bolsa de compras y checkout asistido por WhatsApp.

**Demo pública:** [perfumeria-azul.vercel.app](https://perfumeria-azul.vercel.app)  
**Repositorio:** [github.com/emanuelmonroy2003/perfumeria-azul](https://github.com/emanuelmonroy2003/perfumeria-azul)

## Vista general

- **Inicio editorial** con el logotipo original, frasco Azul Nº 01 y dirección de arte marfil, azul tinta y oro viejo.
- **Colección de 8 fragancias** con filtros por familia, búsqueda por nombre o nota y orden por precio.
- **Ficha de producto** con pirámide olfativa, intensidad, duración, estela, tamaños, stock y añadido a la bolsa.
- **Test “Encuentra tu aroma”** de tres preguntas con recomendación personalizada.
- **Bolsa persistente** en `localStorage`; sobrevive a recargas en el mismo navegador.
- **Checkout por WhatsApp**: valida los datos, genera un código de pedido y abre WhatsApp con el resumen completo. No procesa pagos ni guarda datos en un servidor.
- **Diseño responsive** probado en escritorio, tablet y móvil; navegación móvil, modales, animaciones y foco visible.
- **Páginas legales** base: privacidad, términos y condiciones, cambios y devoluciones.
- **Metadatos y Open Graph**, favicon e iconos de aplicación generados a partir del logo.

## Importante antes de vender

Este despliegue es una **propuesta funcional de lanzamiento**. Los nombres de las fragancias, precios, notas, stock, descripciones e ilustraciones son contenido de ejemplo creado para el rediseño, porque el proyecto original no incluía un catálogo de perfumería. Deben reemplazarse por el catálogo real de Perfumería Azul antes de recibir pedidos comerciales.

- Edita productos, precios, stock y textos en [`lib/catalog.ts`](lib/catalog.ts).
- Reemplaza las ilustraciones de [`public/products`](public/products) por fotografías reales cuando estén disponibles.
- Revisa las páginas de [`app/legal`](app/legal) con un profesional antes de operar comercialmente.
- No se reutilizó la base de datos de S&E Piel Bonita ni se modificaron sus datos. El proyecto no tiene dependencias de Supabase.

## Tecnología

- [Next.js 14](https://nextjs.org/) (App Router) + React 18 + TypeScript
- `lucide-react` para iconografía
- CSS propio, sin framework de UI
- Fuentes autoalojadas: Cormorant Garamond y Manrope (SIL Open Font License)
- Ilustraciones SVG originales generadas para este proyecto

## Ejecutar en local

Requisitos: Node.js 20.9 o superior y pnpm (o npm).

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:3000`.

Para una comprobación de producción:

```bash
pnpm build
pnpm start
```

Verificación de tipos:

```bash
pnpm typecheck
```

## Variables de entorno

Copia `.env.example` a `.env.local` y completa lo que necesites:

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | No | Número que recibe los pedidos, solo dígitos en formato internacional. Para Colombia: `57` + número de 10 dígitos. |
| `NEXT_PUBLIC_SITE_URL` | No | URL pública absoluta para metadatos y Open Graph. En Vercel usa el dominio de producción. |

Sin `NEXT_PUBLIC_WHATSAPP_NUMBER`, el checkout sigue siendo útil: abre WhatsApp con el resumen listo para que el cliente elija el contacto de Perfumería Azul. Al definirlo, el chat se abre directamente con ese número.

> Las variables `NEXT_PUBLIC_*` se incorporan en tiempo de compilación. Después de cambiarlas en Vercel debes hacer un nuevo deployment.

## Flujo de compra

1. El cliente agrega una o varias fragancias a la bolsa.
2. Completa nombre, WhatsApp, ciudad, dirección y notas opcionales.
3. La tienda valida los campos, calcula el total y genera un código `AZ-AAMMDD-XXXX`.
4. Se abre WhatsApp con un mensaje estructurado que incluye productos, cantidades, total y datos de entrega.
5. El pedido solo se considera confirmado cuando el negocio responde por WhatsApp y acuerda disponibilidad, envío y pago.

La bolsa se guarda localmente en el dispositivo del cliente. No hay base de datos, panel administrativo ni backend de pedidos en esta versión. Para gestionar inventario real, pedidos persistentes y usuarios administrativos se puede conectar un backend en una siguiente fase.

## Estructura

| Ruta | Descripción |
| --- | --- |
| `app/page.tsx` | Portada que monta la tienda |
| `app/globals.css` | Sistema visual completo y responsive |
| `app/layout.tsx` | Metadatos, fuentes y layout raíz |
| `components/Storefront.tsx` | Catálogo, bolsa, checkout, modal de producto y navegación |
| `components/AromaQuiz.tsx` | Test olfativo de tres preguntas |
| `components/LegalShell.tsx` | Plantilla de páginas legales |
| `lib/catalog.ts` | Catálogo editable, tipos, precios y utilidades |
| `public/logo-azul*.png` | Logo original y versiones recortadas/claras |
| `public/products/*.svg` | Ilustraciones originales de las fragancias |
| `public/images/esencia-ambar.webp` | Fotografía editorial optimizada |
| `public/fonts/*.woff2` | Fuentes autoalojadas |
| `public/og-cover.jpg` | Imagen para compartir en redes y WhatsApp |

## Diseño

La paleta parte del azul profundo del logotipo original y lo combina con marfil, azul tinta, azul empolvado y oro viejo. La tipografía serif de alto contraste aporta el tono editorial de perfumería y Manrope mantiene clara la interfaz.

Las ilustraciones de producto son SVG originales del proyecto; no se usaron fotografías de marcas de terceros. La fotografía editorial de ambiente (`public/images/esencia-ambar.webp`) proviene de Unsplash y se usa bajo la licencia de Unsplash.

## Despliegue

El proyecto está preparado para Vercel (framework Next.js, build `next build`). Las variables públicas se configuran en el proyecto de Vercel para Production, Preview y Development. El repositorio no contiene tokens, credenciales ni archivos `.env.local`.

El proyecto de Vercel está conectado al repositorio de GitHub: cada push a `main` genera un nuevo despliegue de producción. La variable `NEXT_PUBLIC_SITE_URL` de producción apunta a `https://perfumeria-azul.vercel.app`.

Para publicar manualmente desde la CLI de Vercel:

```bash
vercel --prod
```

---

Hecho con esencia para **Perfumería Azul**.
