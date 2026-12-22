import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type LegalShellProps = {
  eyebrow: string;
  title: string;
  lead: string;
  children: React.ReactNode;
};

export default function LegalShell({ eyebrow, title, lead, children }: LegalShellProps) {
  return (
    <main className="legalPage">
      <div className="container">
        <div className="legalTop">
          <Link href="/" aria-label="Perfumería Azul, volver al inicio">
            <img src="/logo-azul.png" alt="Perfumería Azul" width={240} height={268} />
          </Link>
          <Link className="legalBack" href="/">
            <ArrowLeft size={15} /> Volver a la tienda
          </Link>
        </div>

        <article className="legalContent">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="legalLead">{lead}</p>
          {children}
          <span className="legalDate">Última actualización: diciembre de 2026</span>
        </article>

        <nav className="legalFooter" aria-label="Documentos legales">
          <Link href="/legal/privacidad">Privacidad</Link>
          <Link href="/legal/terminos">Términos y condiciones</Link>
          <Link href="/legal/cambios">Cambios y devoluciones</Link>
        </nav>
      </div>
    </main>
  );
}
