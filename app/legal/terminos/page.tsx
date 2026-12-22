import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones generales para el uso de la tienda y la realización de pedidos en Perfumería Azul.",
};

export default function TerminosPage() {
  return (
    <LegalShell
      eyebrow="INFORMACIÓN LEGAL"
      title="Términos y condiciones"
      lead="Estas condiciones explican cómo funciona la tienda y qué puedes esperar cuando nos escribes para hacer un pedido."
    >
      <h2>Uso de la tienda</h2>
      <p>
        Al navegar por este sitio aceptas usar sus contenidos de forma personal y lícita. La información del catálogo
        es una guía comercial y puede actualizarse sin previo aviso. Nos reservamos el derecho de corregir errores
        evidentes de precio, descripción o disponibilidad antes de confirmar un pedido.
      </p>

      <h2>Cómo se realiza un pedido</h2>
      <p>
        La tienda te permite explorar fragancias, elegir tamaños y preparar una bolsa. Al continuar, completas tus
        datos y generas un resumen con un código de pedido para enviarlo por WhatsApp. La compra solo queda confirmada
        cuando Perfumería Azul valida disponibilidad, valor del envío y forma de pago y te lo comunica por ese mismo
        canal.
      </p>
      <p>
        Esta página no procesa pagos ni solicita datos financieros. El código del pedido sirve para identificar tu
        solicitud, pero no constituye por sí solo una factura, comprobante de pago o garantía de reserva de inventario.
      </p>

      <h2>Precios y disponibilidad</h2>
      <p>
        Los precios se expresan en pesos colombianos (COP) y pueden cambiar antes de la confirmación del pedido. La
        disponibilidad está sujeta a existencias. El costo y el tiempo de entrega se informan al confirmar, según el
        destino y la modalidad acordada.
      </p>

      <h2>Imágenes y descripciones</h2>
      <p>
        Las ilustraciones de fragancias, notas olfativas y descripciones son representaciones comerciales de
        referencia. El diseño del empaque, los tonos y los detalles de presentación pueden variar según el lote o el
        tamaño elegido. Las notas describen la intención de la fragancia y la percepción puede variar de una persona a
        otra.
      </p>

      <h2>Envíos y recepción</h2>
      <p>
        Coordinamos cada envío por WhatsApp. Al recibir tu pedido, revísalo y déjanos saber de inmediato si llegó
        incompleto, equivocado o con algún daño. Conserva el empaque y los productos hasta que resolvamos la novedad.
      </p>

      <h2>Propiedad intelectual</h2>
      <p>
        La marca Perfumería Azul, su logotipo, textos, ilustraciones y el diseño de esta tienda están protegidos por
        las normas de propiedad intelectual. No está permitido reproducirlos, modificarlos o usarlos comercialmente sin
        autorización previa.
      </p>

      <h2>Ley aplicable</h2>
      <p>
        Estos términos se rigen por las leyes de la República de Colombia. Las disposiciones sobre protección al
        consumidor y derecho de retracto aplicables prevalecen sobre cualquier condición de este documento. Para
        cualquier consulta puedes escribirnos por los canales de WhatsApp publicados en la tienda.
      </p>
    </LegalShell>
  );
}
