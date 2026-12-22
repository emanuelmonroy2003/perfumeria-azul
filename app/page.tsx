import Storefront from "@/components/Storefront";
import { defaultStoreSettings, familyFilters, products as fallbackProducts } from "@/lib/catalog";
import { getStorefrontData, type StorefrontData } from "@/lib/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function HomePage() {
  let data: StorefrontData;
  try {
    data = await getStorefrontData();
  } catch (error) {
    console.error("[azul-storefront] No se pudo leer el catálogo dinámico:", error instanceof Error ? error.message : String(error));
    const now = new Date().toISOString();
    const fallbackCategories = [
      {
        id: "perfumeria",
        name: "Perfumería",
        slug: "perfumeria",
        description: "Fragancias y creación de autor.",
        sortOrder: 1,
        createdAt: now,
        updatedAt: now,
      },
    ];
    const fallbackSubcategories = familyFilters
      .filter((filter) => filter.id !== "todos")
      .map((filter, index) => ({
        id: `olf-${filter.id}`,
        categoryId: "perfumeria",
        name: filter.label,
        slug: filter.id,
        description: "",
        sortOrder: index + 1,
        createdAt: now,
        updatedAt: now,
      }));
    data = {
      products: fallbackProducts.map((product, index) => ({
        ...product,
        categoryId: "perfumeria",
        subcategoryId: `olf-${product.family}`,
        active: product.active !== false,
        sortOrder: product.sortOrder ?? index + 1,
      })),
      settings: {
        ...defaultStoreSettings,
        announcement: [...defaultStoreSettings.announcement],
      },
      categories: fallbackCategories,
      subcategories: fallbackSubcategories,
    } as StorefrontData;
  }
  return (
    <Storefront
      initialProducts={data.products}
      settings={data.settings}
      categories={data.categories}
      subcategories={data.subcategories}
    />
  );
}
