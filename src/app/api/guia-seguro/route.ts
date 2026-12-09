import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Email inválido." }, { status: 400 });
    }

    // 1. Guardar en Supabase (source = 'guia_110')
    const { error: dbError } = await supabaseAdmin
      .from("leads")
      .upsert(
        { email: email.toLowerCase().trim(), source: "guia_110" },
        { onConflict: "email", ignoreDuplicates: true }
      );

    if (dbError) {
      console.error("Error guardando lead:", dbError);
    }

    // 2. Enviar email con Resend (Asunto y HTML)
    const { error: emailError } = await resend.emails.send({
      from: "Controlador de Documentos <hola@controladordocumentos.com>",
      to: email,
      subject: "Tu guía: La Regla del 110% en seguros de transporte",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; color: #0F172A;">
          <h1 style="font-size: 22px; font-weight: bold; margin-bottom: 16px;">Aquí tienes tu guía</h1>
          <p style="font-size: 15px; color: #475569; line-height: 1.6; margin-bottom: 16px;">
            Gracias por descargar la guía. La tienes adjunta a este email en PDF.
          </p>
          <p style="font-size: 15px; color: #475569; line-height: 1.6; margin-bottom: 24px;">
            Úsala para revisar tu próxima operación. Recuerda que el seguro debe cubrir el 110% del valor CIF (Mercancía + Flete + Seguro). Si no lo hace, estás perdiendo dinero.
          </p>
          <p style="font-size: 15px; color: #475569; line-height: 1.6; margin-bottom: 24px;">
            Y si quieres comprobar tu certificado en 10 segundos, prueba nuestra herramienta:
          </p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 24px;">
            <tr>
              <td align="center" style="background-color: #2563EB; border-radius: 8px;">
                <a href="https://www.controladordocumentos.com/verificador-seguro" style="display: inline-block; padding: 12px 28px; font-size: 15px; font-weight: 600; color: #FFFFFF; text-decoration: none;">
                  Verificar mi seguro gratis →
                </a>
              </td>
            </tr>
          </table>
          <p style="font-size: 15px; color: #475569; margin-bottom: 8px;">Un saludo,</p>
          <p style="font-size: 15px; color: #475569;">El equipo de Controlador de Documentos</p>
        </div>
      `,
      attachments: [
        {
          filename: "guia-regla-110.pdf",
          // OJO: Aquí debes subir el PDF que generes a tu carpeta public/ y poner la URL real.
          // Ejemplo: https://www.controladordocumentos.com/recursos/guia-regla-110.pdf
          path: "https://www.controladordocumentos.com/recursos/guia-regla-110.pdf",
        },
      ],
    });

    if (emailError) {
      console.error("Error enviando email:", emailError);
      return NextResponse.json({ error: "No se pudo enviar el email." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error en /api/guia-seguro:", error);
    return NextResponse.json({ error: "Error inesperado." }, { status: 500 });
  }
}