import type { Metadata } from "next";
import LegalShell from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Cambios y devoluciones",
  description: "Información práctica sobre cambios, devoluciones y garantías en Perfumería Azul.",
};

export default function CambiosPage() {
  return (
    <LegalShell
      eyebrow="INFORMACIÓN LEGAL"
      title="Cambios y devoluciones"
      lead="Queremos que tu experiencia con Azul sea tan especial como su aroma. Si algo no sale como esperabas, cuéntanos."
    >
      <h2>Antes de enviar un producto</h2>
      <p>
        Escríbenos por WhatsApp con tu código de pedido y una breve explicación. Te indicaremos los pasos y la
        dirección de devolución cuando corresponda. No envíes productos sin coordinar previamente con nosotros.
      </p>

      <h2>Derecho de retracto</h2>
      <p>
        En las compras a distancia puedes ejercer el derecho de retracto dentro de los plazos legales aplicables en
        Colombia. Para ello, el producto debe estar sin uso, conservar sus sellos, empaques y accesorios completos.
        Una vez recibida y verificada la devolución, acordaremos el reembolso por el mismo medio de pago utilizado,
        dentro de los términos que fije la ley.
      </p>
      <p>
        Los costos asociados al transporte por retracto pueden ser asumidos por el cliente, salvo que la ley disponga
        otra cosa. Algunos productos personalizados o por razones de higiene pueden no admitir cambio una vez abiertos,
        cuando la normativa aplicable lo permita.
      </p>

      <h2>Productos dañados, incompletos o equivocados</h2>
      <p>
        Si tu pedido llegó con un daño, faltó un artículo o recibiste una referencia distinta a la confirmada,
        escríbenos dentro de las 48 horas siguientes a la entrega, adjuntando fotografías del empaque y del producto.
        Realizaremos la reposición, el cambio o el reembolso que corresponda, según disponibilidad y acuerdo contigo.
      </p>

      <h2>Garantía</h2>
      <p>
        Todos los productos cuentan con garantía legal por calidad e idoneidad. Si detectas un defecto de fabricación o
        una diferencia relevante frente a lo confirmado, contáctanos para revisar el caso. La garantía no cubre el
        desgaste normal, el uso indebido, la exposición prolongada al calor o daños ocasionados por un manejo
        inadecuado del producto.
      </p>

      <h2>Reembolsos</h2>
      <p>
        Cuando corresponda un reembolso, se realizará por el mismo medio de pago empleado en la compra. Los tiempos de
        acreditación dependen de la entidad financiera o del medio de pago. Te informaremos por WhatsApp el momento en
        que procesemos la devolución.
      </p>
    </LegalShell>
  );
}
