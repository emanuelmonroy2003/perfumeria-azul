import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/AdminLoginForm";
import { isAdminAuthenticated, isAuthConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  if (isAdminAuthenticated()) redirect("/admin");
  return <AdminLoginForm configured={isAuthConfigured()} />;
}
