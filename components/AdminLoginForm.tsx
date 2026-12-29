"use client";

import { ArrowLeft, Eye, EyeOff, LockKeyhole, LogIn, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "No pudimos iniciar sesión.");
      router.replace("/admin");
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No pudimos iniciar sesión.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="adminLoginPage">
      <div className="adminLoginGlow" aria-hidden="true" />
      <div className="adminLoginWrap">
        <a className="adminLoginBack" href="/">
          <ArrowLeft size={15} /> Volver a la tienda
        </a>
        <section className="adminLoginCard">
          <div className="adminLoginBrand">
            <img src="/logo-azul.png" alt="Perfumería Azul" width={240} height={268} />
          </div>
          <span className="eyebrow">
            <Sparkles size={13} /> PANEL PRIVADO
          </span>
          <h1>
            Administración
            <em>Azul.</em>
          </h1>
          <p className="adminLoginLead">
            Gestiona la colección, confirma pedidos y mantén al día la atención de tu tienda.
          </p>
          {!configured && (
            <div className="adminLoginWarning" role="alert">
              <ShieldCheck size={17} />
              <p>
                El acceso aún no está configurado. Verifica <code>AZUL_DATA_READ_WRITE_TOKEN</code> y{" "}
                <code>ADMIN_SESSION_SECRET</code>. Para crear el primer usuario, configura también{" "}
                <code>ADMIN_USERNAME</code> y <code>ADMIN_PASSWORD_HASH</code>.
              </p>
            </div>
          )}
          <form className="adminLoginForm" onSubmit={submit}>
            <label htmlFor="admin-username">Usuario</label>
            <div className="adminPasswordWrap">
              <UserRound size={17} aria-hidden="true" />
              <input
                id="admin-username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Ingresa tu usuario"
                autoFocus
                autoComplete="username"
                required
                disabled={busy || !configured}
              />
            </div>
            <label htmlFor="admin-password">Contraseña de administración</label>
            <div className="adminPasswordWrap">
              <LockKeyhole size={17} aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
                required
                disabled={busy || !configured}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {error && (
              <p className="adminLoginError" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="adminLoginSubmit" disabled={busy || !username || !password || !configured}>
              <LogIn size={17} /> {busy ? "Verificando..." : "Entrar al panel"}
            </button>
          </form>
          <p className="adminLoginNote">
            <ShieldCheck size={13} /> Sesión protegida por cookie HttpOnly. No compartas tu contraseña.
          </p>
        </section>
        <p className="adminLoginFoot">Perfumería Azul · Administración privada</p>
      </div>
    </main>
  );
}
