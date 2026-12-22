import Storefront from "@/components/Storefront";
import { defaultStoreSettings, products as fallbackProducts } from "@/lib/catalog";
import { getStorefrontData, type StorefrontData } from "@/lib/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function HomePage() {
  let data: StorefrontData;
  try {
    data = await getStorefrontData();
  } catch (error) {
    console.error("[azul-storefront] No se pudo leer el catálogo dinámico:", error instanceof Error ? error.message : String(error));
    data = {
      products: fallbackProducts.map((product, index) => ({
        ...product,
        active: product.active !== false,
        sortOrder: product.sortOrder ?? index + 1,
      })),
      settings: {
        ...defaultStoreSettings,
        announcement: [...defaultStoreSettings.announcement],
      },
    } as StorefrontData;
  }
  return <Storefront initialProducts={data.products} settings={data.settings} />;
}
