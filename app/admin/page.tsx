import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import { defaultStoreSettings, products as fallbackProducts } from "@/lib/catalog";
import { getAdminData, listOrders, type OrderRecord } from "@/lib/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function AdminPage() {
  if (!isAdminAuthenticated()) redirect("/admin/login");
  try {
    const [data, orders] = await Promise.all([getAdminData(), listOrders()]);
    return (
      <AdminDashboard
        initialProducts={data.products}
        initialSettings={data.settings}
        initialOrders={orders}
        storageReady={data.storageReady}
      />
    );
  } catch (error) {
    console.error("[azul-admin] No se pudieron cargar los datos:", error instanceof Error ? error.message : String(error));
    return (
      <AdminDashboard
        initialProducts={fallbackProducts.map((product, index) => ({
          ...product,
          active: true,
          sortOrder: index + 1,
        }))}
        initialSettings={{ ...defaultStoreSettings, announcement: [...defaultStoreSettings.announcement] as typeof defaultStoreSettings.announcement }}
        initialOrders={[] as OrderRecord[]}
        storageReady={false}
        initialError="No pudimos cargar los datos guardados. Revisa la conexión con Vercel Blob e intenta de nuevo."
      />
    );
  }
}
