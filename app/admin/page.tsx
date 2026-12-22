import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import { defaultStoreSettings, products as fallbackProducts } from "@/lib/catalog";
import { getAdminData, type Customer, type OrderRecord, type PaymentAccount, type PaymentRecord } from "@/lib/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function AdminPage() {
  if (!isAdminAuthenticated()) redirect("/admin/login");
  try {
    const data = await getAdminData();
    return (
      <AdminDashboard
        initialProducts={data.products}
        initialSettings={data.settings}
        initialOrders={data.orders}
        initialCustomers={data.customers}
        initialPayments={data.payments}
        initialPaymentAccounts={data.paymentAccounts}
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
        initialCustomers={[] as Customer[]}
        initialPayments={[] as PaymentRecord[]}
        initialPaymentAccounts={[] as PaymentAccount[]}
        storageReady={false}
        initialError="No pudimos cargar los datos guardados. Revisa la conexión con Vercel Blob e intenta de nuevo."
      />
    );
  }
}
