import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo cuidamos y usamos tus datos personales en Perfumería Azul.",
};

export default function PrivacidadPage() {
  return (
    <LegalShell
      eyebrow="INFORMACIÓN LEGAL"
      title="Política de privacidad"
      lead="Tu confianza también se cuida. Aquí te contamos, de forma clara, qué pasa con la información que compartes al usar la tienda."
    >
      <h2>Quién es responsable</h2>
      <p>
        Perfumería Azul es la responsable de la información que recibe a través de sus canales de atención. Para
        cualquier consulta relacionada con esta política puedes escribirnos por los canales de WhatsApp publicados en
        esta tienda.
      </p>

      <h2>Qué datos recibimos</h2>
      <p>
        Cuando preparas un pedido puedes incluir tu nombre, número de WhatsApp, ciudad, dirección de entrega y notas
        adicionales. Estos datos se escriben únicamente en tu navegador y se incorporan al mensaje que tú decides
        enviarnos por WhatsApp. Esta página no transmite ni almacena el formulario en un servidor propio.
      </p>
      <p>
        Si nos contactas directamente, recibiremos la información que decidas compartirnos, como tu nombre, número de
        teléfono, dirección, historial de conversación y detalles del pedido o de la atención solicitada.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Atender consultas y ayudarte a elegir una fragancia.</li>
        <li>Confirmar disponibilidad, precio, envío y forma de pago de tu pedido.</li>
        <li>Coordinar la entrega, resolver novedades y gestionar cambios o devoluciones.</li>
        <li>Cumplir obligaciones legales, contables o tributarias cuando correspondan.</li>
      </ul>
      <p>
        No vendemos ni alquilamos tus datos. Solo los compartimos con quienes apoyan la operación logística o de pagos
        cuando resulte necesario para completar tu compra, o cuando exista una obligación legal.
      </p>

      <h2>WhatsApp y servicios de terceros</h2>
      <p>
        Los botones de pedido y asesoría abren WhatsApp, un servicio de Meta. Al usarlo, la conversación y la
        información que envíes quedan sujetas también a las políticas y condiciones de ese servicio. Te recomendamos
        revisar sus ajustes de privacidad.
      </p>

      <h2>Almacenamiento en tu dispositivo</h2>
      <p>
        Usamos el almacenamiento local de tu navegador para recordar las fragancias que agregaste a la bolsa. Esta
        información permanece en tu dispositivo y puedes borrarla vaciando la bolsa o limpiando los datos del sitio.
        No utilizamos cookies de publicidad ni herramientas de seguimiento comportamental.
      </p>

      <h2>Conservación y seguridad</h2>
      <p>
        Conservamos la información relacionada con pedidos durante el tiempo necesario para prestar el servicio,
        atender reclamaciones y cumplir obligaciones legales. Aplicamos medidas razonables para protegerla y limitamos
        su acceso a quienes la necesitan para atenderte.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes solicitar el acceso, actualización, corrección o eliminación de tus datos, así como revocar la
        autorización que hayas otorgado, escribiéndonos por nuestros canales de atención. Incluye tu nombre y el
        detalle de tu solicitud para que podamos identificarla y responderte. También puedes acudir a la autoridad
        competente en materia de protección de datos.
      </p>

      <h2>Cambios en esta política</h2>
      <p>
        Podemos actualizar este documento para reflejar cambios en la tienda o en la normativa aplicable. Publicaremos
        la versión vigente en esta misma página con su fecha de actualización.
      </p>
    </LegalShell>
  );
}
