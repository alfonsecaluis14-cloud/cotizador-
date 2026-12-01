import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { aNumero, calcularCobro, calcularPartida, calcularTotales, formatoDinero, formatoFecha, formatoNumero, sumarDias, textoMedida, textoPiezas, totalCotizacion } from "./calculos";
import type { Cotizacion, Negocio, Pago } from "./tipos";

const PRIMARIO: [number, number, number] = [234, 88, 12]; // naranja
const OSCURO: [number, number, number] = [30, 41, 59];
const GRIS: [number, number, number] = [100, 116, 139];
const VERDE: [number, number, number] = [21, 128, 61];
const MARGEN = 40;

/** Qué documento se genera a partir de la cotización. */
export type Documento = { tipo: "cotizacion" } | { tipo: "factura" } | { tipo: "recibo"; pagoId: string };

export const AVISO_SIN_VALOR_FISCAL = "DOCUMENTO SIN VALOR FISCAL. No sustituye una factura electrónica (e-CF).";

/** Las fuentes del PDF solo aceptan caracteres latinos básicos: cambiamos los demás. */
function limpiar(texto: string): string {
  return (texto || "")
    .replace(/[•·▪●◦]/g, "-")
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\n\x20-\xFF]/g, "");
}

function tipoImagen(dataUrl: string): "JPEG" | "PNG" {
  return dataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
}

function pagoDe(c: Cotizacion, d: Documento): Pago | undefined {
  return d.tipo === "recibo" ? c.factura?.pagos.find((p) => p.id === d.pagoId) : undefined;
}

/** Número del documento: COT-0001, FAC-0001 o REC-0001. */
export function numeroDe(c: Cotizacion, d: Documento = { tipo: "cotizacion" }): string {
  if (d.tipo === "factura") return c.factura?.numero ?? c.numero;
  if (d.tipo === "recibo") return pagoDe(c, d)?.recibo ?? c.numero;
  return c.numero;
}

export function nombreArchivoPdf(c: Cotizacion, d: Documento = { tipo: "cotizacion" }): string {
  const cliente = (c.cliente.nombre || "cliente")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
  return `${numeroDe(c, d)}-${cliente || "cliente"}.pdf`;
}

export function mensajeWhatsApp(c: Cotizacion, negocio: Negocio, d: Documento = { tipo: "cotizacion" }): string {
  const t = calcularTotales(c.partidas, c.extras, c.config);
  const m = c.config.moneda;
  const nombre = c.cliente.nombre.trim().split(/\s+/)[0] || "";
  const saludo = nombre ? `Hola ${nombre}` : "Hola";
  const de = negocio.nombre ? `, saludos de ${negocio.nombre}` : "";
  if (d.tipo === "factura" && c.factura) {
    const cobro = calcularCobro(totalCotizacion(c), c.factura.pagos);
    return (
      `${saludo}${de}.\n\n` +
      `Aquí está tu factura *${c.factura.numero}* por *${formatoDinero(cobro.total, m)}*.\n` +
      (cobro.pagado > 0 ? `Pagado: ${formatoDinero(cobro.pagado, m)}. ` : "") +
      (cobro.pendiente > 0 ? `Pendiente: *${formatoDinero(cobro.pendiente, m)}*.\n` : "¡Está saldada! Gracias.\n") +
      `\nTe acabo de enviar el PDF.`
    );
  }
  if (d.tipo === "recibo") {
    const pago = pagoDe(c, d);
    const cobro = calcularCobro(totalCotizacion(c), c.factura?.pagos);
    return (
      `${saludo}${de}.\n\n` +
      `Recibimos tu pago de *${formatoDinero(pago?.monto ?? 0, m)}*. ¡Gracias! 🙌\n` +
      `Recibo: ${pago?.recibo ?? ""}` +
      (cobro.pendiente > 0 ? `. Queda pendiente: ${formatoDinero(cobro.pendiente, m)}.\n` : `. La factura quedó saldada.\n`) +
      `\nTe acabo de enviar el recibo en PDF.`
    );
  }
  return (
    `${saludo}${de}.\n\n` +
    `Aquí está tu cotización *${c.numero}* por un total de *${formatoDinero(t.total, m)}*.\n` +
    (t.anticipo > 0 && t.anticipo < t.total ? `Anticipo para empezar: ${formatoDinero(t.anticipo, m)}.\n` : "") +
    `\nTe acabo de enviar el PDF. Cualquier pregunta, a la orden.`
  );
}

/* ------------------------------------------------------------------ */

function encabezado(doc: jsPDF, negocio: Negocio, titulo: string, numero: string, lineasDerecha: string[]): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  let y = MARGEN;
  let xTexto = MARGEN;
  let alto = 0;
  if (negocio.logo && negocio.logoAncho > 0 && negocio.logoAlto > 0) {
    const escala = Math.min(110 / negocio.logoAncho, 70 / negocio.logoAlto);
    const w = negocio.logoAncho * escala;
    const h = negocio.logoAlto * escala;
    try {
      doc.addImage(negocio.logo, tipoImagen(negocio.logo), MARGEN, y, w, h);
      xTexto = MARGEN + w + 14;
      alto = h;
    } catch {
      /* logo dañado: seguimos sin logo */
    }
  }

  const anchoInfo = derecha - 170 - xTexto;
  doc.setTextColor(...OSCURO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  const lineasNombre = doc.splitTextToSize(limpiar(negocio.nombre || "Mi negocio"), anchoInfo);
  doc.text(lineasNombre, xTexto, y + 14);
  let yInfo = y + 14 + (lineasNombre.length - 1) * 17 + 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  for (const linea of [
    negocio.especialidad,
    negocio.rnc && `RNC / Cédula: ${negocio.rnc}`,
    negocio.whatsapp && `WhatsApp: ${negocio.whatsapp}`,
    negocio.zona,
    negocio.correo,
  ].filter(Boolean) as string[]) {
    const partes = doc.splitTextToSize(limpiar(linea), anchoInfo);
    doc.text(partes, xTexto, yInfo);
    yInfo += partes.length * 12;
  }
  alto = Math.max(alto, yInfo - y - 8);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PRIMARIO);
  doc.text(titulo, derecha, y + 16, { align: "right" });
  doc.setFontSize(12);
  doc.setTextColor(...OSCURO);
  doc.text(numero, derecha, y + 34, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  lineasDerecha.forEach((l, i) => doc.text(limpiar(l), derecha, y + 50 + i * 13, { align: "right" }));
  alto = Math.max(alto, 40 + lineasDerecha.length * 13);

  y += alto + 14;
  doc.setDrawColor(...PRIMARIO);
  doc.setLineWidth(2);
  doc.line(MARGEN, y, derecha, y);
  return y + 20;
}

function avisoSinValorFiscal(doc: jsPDF, y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  doc.setFillColor(241, 245, 249);
  doc.rect(MARGEN, y - 12, derecha - MARGEN, 20, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...GRIS);
  doc.text(AVISO_SIN_VALOR_FISCAL, MARGEN + 8, y + 1);
  return y + 22;
}

function bloqueCliente(doc: jsPDF, c: Cotizacion, etiqueta: string, y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...GRIS);
  doc.text(etiqueta, MARGEN, y);
  y += 15;
  doc.setFontSize(12);
  doc.setTextColor(...OSCURO);
  doc.text(limpiar(c.cliente.nombre || "Cliente"), MARGEN, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  for (const linea of [c.cliente.telefono && `Tel.: ${c.cliente.telefono}`, c.cliente.direccion, c.cliente.nota && `Nota: ${c.cliente.nota}`].filter(Boolean) as string[]) {
    const partes = doc.splitTextToSize(limpiar(linea), derecha - MARGEN);
    doc.text(partes, MARGEN, y);
    y += partes.length * 12;
  }
  return y + 8;
}

function tablaPartidas(doc: jsPDF, c: Cotizacion, y: number): number {
  const m = c.config.moneda;
  const dinero = (n: number) => formatoDinero(n, m);
  const desglosado = c.desglosado;
  const cabecera = desglosado
    ? ["Descripción", "Tipo", "Medida", "Material", "Materiales", "Mano de obra", "Total"]
    : ["Descripción", "Tipo", "Medida", "Material", "Precio"];
  const filas: string[][] = c.partidas.map((p) => {
    const r = calcularPartida(p);
    const base = [limpiar(p.descripcion || p.tipo.nombre), limpiar(p.tipo.nombre), limpiar(textoMedida(p)), limpiar(textoPiezas(r) ?? "-")];
    return desglosado ? [...base, dinero(r.materiales), dinero(r.manoObra), dinero(r.subtotal)] : [...base, dinero(r.subtotal)];
  });
  const vacias = desglosado ? ["", "", "", "", ""] : ["", "", ""];
  const transporte = aNumero(c.extras.transporte);
  if (transporte > 0) filas.push(["Transporte", ...vacias, dinero(transporte)]);
  for (const o of c.extras.otros) {
    const monto = aNumero(o.monto);
    if (monto > 0) filas.push([limpiar(o.descripcion || "Otro cargo"), ...vacias, dinero(monto)]);
  }
  if (filas.length === 0) filas.push(["Sin partidas", ...vacias, dinero(0)]);

  const columnasDinero = desglosado ? [4, 5, 6] : [4];
  autoTable(doc, {
    startY: y,
    head: [cabecera],
    body: filas,
    margin: { left: MARGEN, right: MARGEN, bottom: 50 },
    theme: "grid",
    styles: { font: "helvetica", fontSize: desglosado ? 8.5 : 9.5, cellPadding: 5, textColor: OSCURO, lineColor: [226, 232, 240], lineWidth: 0.5, valign: "middle" },
    headStyles: { fillColor: PRIMARIO, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell: (data) => {
      if (data.section === "head") {
        if (columnasDinero.includes(data.column.index)) data.cell.styles.halign = "right";
        if (data.column.index === 3) data.cell.styles.halign = "center";
      }
    },
    columnStyles: Object.fromEntries([
      [0, { cellWidth: "auto", fontStyle: "bold" }],
      [3, { halign: "center", cellWidth: desglosado ? 58 : 70 }],
      ...columnasDinero.map((i) => [i, { halign: "right", cellWidth: desglosado ? 70 : 95 }]),
    ]),
  });
  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16;
}

type LineaTotal = [etiqueta: string, valor: string, estilo?: "grande" | "fuerte" | "suave" | "verde"];

function bloqueTotales(doc: jsPDF, lineas: LineaTotal[], y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const altoPag = doc.internal.pageSize.getHeight();
  if (y + lineas.length * 18 + 40 > altoPag - 60) {
    doc.addPage();
    y = MARGEN;
  }
  const x = derecha - 230;
  for (const [etiqueta, valor, estilo] of lineas) {
    if (estilo === "grande") {
      y += 6;
      doc.setFillColor(...PRIMARIO);
      doc.rect(x - 10, y - 15, derecha - x + 10, 26, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text(etiqueta, x, y + 3);
      doc.text(valor, derecha - 8, y + 3, { align: "right" });
      y += 28;
      continue;
    }
    doc.setTextColor(...(estilo === "suave" ? GRIS : estilo === "verde" ? VERDE : OSCURO));
    doc.setFont("helvetica", estilo === "fuerte" || estilo === "verde" ? "bold" : "normal");
    doc.setFontSize(10);
    doc.text(etiqueta, x, y);
    doc.text(valor, derecha - 8, y, { align: "right" });
    y += 17;
  }
  return y;
}

function lineasDeTotales(c: Cotizacion): LineaTotal[] {
  const t = calcularTotales(c.partidas, c.extras, c.config);
  const dinero = (n: number) => formatoDinero(n, c.config.moneda);
  const l: LineaTotal[] = [["Subtotal", dinero(t.subtotal)]];
  if (t.descuento > 0) l.push([c.extras.descuentoTipo === "pct" ? `Descuento (${formatoNumero(Math.min(aNumero(c.extras.descuentoValor), 100))}%)` : "Descuento", `- ${dinero(t.descuento)}`]);
  if (c.config.itbisActivo) l.push([`ITBIS (${formatoNumero(c.config.itbisPct)}%)`, dinero(t.itbis)]);
  l.push(["TOTAL", dinero(t.total), "grande"]);
  return l;
}

function textoLargo(doc: jsPDF, titulo: string, texto: string, y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const altoPag = doc.internal.pageSize.getHeight();
  const lineas = doc.splitTextToSize(limpiar(texto.trim()), derecha - MARGEN);
  y += 14;
  if (y + 20 + Math.min(lineas.length, 4) * 12 > altoPag - 60) {
    doc.addPage();
    y = MARGEN;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...OSCURO);
  doc.text(titulo, MARGEN, y);
  y += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  for (const linea of lineas) {
    if (y > altoPag - 60) {
      doc.addPage();
      y = MARGEN;
    }
    doc.text(linea, MARGEN, y);
    y += 12;
  }
  return y;
}

function pie(doc: jsPDF, numero: string, sinValorFiscal: boolean) {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const altoPag = doc.internal.pageSize.getHeight();
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text(sinValorFiscal ? "Sin valor fiscal · Generado con Cotizador Pro" : "Cotización generada con Cotizador Pro", MARGEN, altoPag - 24);
    doc.text(`${numero} · Página ${i} de ${paginas}`, derecha, altoPag - 24, { align: "right" });
  }
}

/* ------------------------------------------------------------------ */

export function generarPdf(c: Cotizacion, negocio: Negocio, d: Documento = { tipo: "cotizacion" }): Blob {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const dinero = (n: number) => formatoDinero(n, c.config.moneda);

  if (d.tipo === "cotizacion") {
    let y = encabezado(doc, negocio, "COTIZACIÓN", c.numero, [
      `Fecha: ${formatoFecha(c.fecha)}`,
      `Válida hasta: ${formatoFecha(sumarDias(c.fecha, c.config.validezDias))}`,
    ]);
    y = bloqueCliente(doc, c, "PREPARADA PARA", y);
    y = tablaPartidas(doc, c, y);
    const t = calcularTotales(c.partidas, c.extras, c.config);
    const lineas = lineasDeTotales(c);
    if (t.anticipo > 0) lineas.push([`Anticipo (${formatoNumero(c.config.anticipoPct)}%)`, dinero(t.anticipo), "fuerte"], ["Balance al terminar", dinero(t.balance), "suave"]);
    y = bloqueTotales(doc, lineas, y);
    if (c.config.condiciones.trim()) textoLargo(doc, "Condiciones", c.config.condiciones, y);
    pie(doc, c.numero, false);
    return doc.output("blob");
  }

  if (!c.factura) throw new Error("La cotización no tiene factura");
  const f = c.factura;

  if (d.tipo === "factura") {
    const cobro = calcularCobro(totalCotizacion(c), f.pagos);
    let y = encabezado(doc, negocio, "FACTURA", f.numero, [`Fecha: ${formatoFecha(f.fecha)}`, `Según cotización ${c.numero}`]);
    y = avisoSinValorFiscal(doc, y);
    y = bloqueCliente(doc, c, "FACTURAR A", y);
    y = tablaPartidas(doc, c, y);
    const lineas = lineasDeTotales(c);
    lineas.push(["Pagado", dinero(cobro.pagado), cobro.pagada ? "verde" : "fuerte"]);
    lineas.push([cobro.pagada ? "Saldada" : "Pendiente por pagar", dinero(cobro.pendiente), cobro.pagada ? "verde" : "fuerte"]);
    y = bloqueTotales(doc, lineas, y);
    if (f.pagos.length) {
      y += 10;
      autoTable(doc, {
        startY: y,
        head: [["Pagos recibidos", "Recibo", "Fecha", "Monto"]],
        body: f.pagos.map((p) => [limpiar(p.nota || "Pago"), p.recibo, formatoFecha(p.fecha), dinero(p.monto)]),
        margin: { left: MARGEN, right: MARGEN, bottom: 50 },
        theme: "plain",
        styles: { font: "helvetica", fontSize: 9, cellPadding: 4, textColor: OSCURO },
        headStyles: { textColor: GRIS, fontStyle: "bold", fontSize: 8.5 },
        columnStyles: { 3: { halign: "right" } },
        didParseCell: (data) => {
          if (data.section === "head" && data.column.index === 3) data.cell.styles.halign = "right";
        },
      });
    }
    pie(doc, f.numero, true);
    return doc.output("blob");
  }

  // Recibo de pago
  const pago = pagoDe(c, d);
  if (!pago) throw new Error("No existe ese pago");
  const hastaEste = f.pagos.slice(0, f.pagos.findIndex((p) => p.id === pago.id) + 1);
  const cobro = calcularCobro(totalCotizacion(c), hastaEste);
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  let y = encabezado(doc, negocio, "RECIBO DE PAGO", pago.recibo, [`Fecha: ${formatoFecha(pago.fecha)}`, `Factura ${f.numero}`]);
  y = avisoSinValorFiscal(doc, y);
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...GRIS);
  doc.text("Recibimos de:", MARGEN, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...OSCURO);
  doc.text(limpiar(c.cliente.nombre || "Cliente"), MARGEN + 90, y);
  y += 30;

  doc.setFillColor(255, 247, 237);
  doc.rect(MARGEN, y - 20, derecha - MARGEN, 44, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...GRIS);
  doc.text("La suma de:", MARGEN + 12, y + 6);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...PRIMARIO);
  doc.text(dinero(pago.monto), derecha - 12, y + 8, { align: "right" });
  y += 46;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...GRIS);
  const concepto = doc.splitTextToSize(
    limpiar(`Por concepto de: ${pago.nota || "pago"} de la factura ${f.numero} (cotización ${c.numero}).`),
    derecha - MARGEN,
  );
  doc.text(concepto, MARGEN, y);
  y += concepto.length * 14 + 14;

  y = bloqueTotales(
    doc,
    [
      ["Total de la factura", dinero(cobro.total)],
      ["Pagado hasta hoy", dinero(cobro.pagado), "fuerte"],
      [cobro.pagada ? "Saldada" : "Queda pendiente", dinero(cobro.pendiente), cobro.pagada ? "verde" : "fuerte"],
    ],
    y,
  );

  y += 50;
  doc.setDrawColor(...GRIS);
  doc.setLineWidth(0.7);
  doc.line(MARGEN, y, MARGEN + 220, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  doc.text(limpiar(`Recibido por: ${negocio.nombre || ""}`), MARGEN, y + 14);

  pie(doc, pago.recibo, true);
  return doc.output("blob");
}
