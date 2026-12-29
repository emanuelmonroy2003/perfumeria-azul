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
        Cuando preparas un pedido incluyes tu nombre, número de WhatsApp, tipo y número de identificación (cédula o
        NIT), ciudad, dirección de entrega y notas adicionales. Al confirmar el formulario, esos datos se envían a
        nuestro sistema de gestión alojado en Vercel y
        se guardan en un almacenamiento privado (Vercel Blob) junto con las fragancias elegidas, el total, el estado y
        un código de pedido. Cuando el equipo registra un abono, también guarda el monto, método de pago, cuenta de
        cobro y la nota asociada. La tienda no solicita ni almacena números de tarjetas, contraseñas bancarias ni
        claves de acceso.
      </p>
      <p>
        Si nos contactas directamente, recibiremos la información que decidas compartirnos, como tu nombre, número de
        teléfono, dirección, historial de conversación y detalles del pedido o de la atención solicitada.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Atender consultas y ayudarte a elegir una fragancia.</li>
        <li>Confirmar disponibilidad, precio, envío y forma de pago de tu pedido.</li>
        <li>Identificar y registrar al cliente junto con su pedido.</li>
        <li>Registrar abonos, saldos pendientes y el historial de pagos asociado a tus pedidos.</li>
        <li>Coordinar la entrega, resolver novedades y gestionar cambios o devoluciones.</li>
        <li>Cumplir obligaciones legales, contables o tributarias cuando correspondan.</li>
      </ul>
      <p>
        No vendemos ni alquilamos tus datos. Solo los compartimos con proveedores que apoyan la operación técnica,
        logística o de pagos cuando resulte necesario para atender tu compra, o cuando exista una obligación legal.
        Vercel presta el alojamiento de la tienda y el almacenamiento privado de los pedidos; WhatsApp, un servicio de
        Meta, transporta la conversación y el resumen que tú decides enviarnos.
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
        El panel administrativo utiliza una cookie técnica de sesión, protegida y de acceso exclusivo del equipo de la
        tienda. No utilizamos cookies de publicidad ni herramientas de seguimiento comportamental.
      </p>

      <h2>Conservación y seguridad</h2>
      <p>
        Conservamos la información relacionada con pedidos durante el tiempo necesario para prestar el servicio,
        atender reclamaciones y cumplir obligaciones legales. Aplicamos medidas razonables para protegerla y limitamos
        su acceso a quienes la necesitan para atenderte. Los pedidos se guardan en un almacén privado y solo pueden
        consultarse desde el panel administrativo autenticado. La bolsa de compras se conserva únicamente en tu
        navegador hasta que la vacías o limpias los datos del sitio.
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
