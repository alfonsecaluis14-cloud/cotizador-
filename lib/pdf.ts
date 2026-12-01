import { jsPDF } from "jspdf";
import autoTable, { type RowInput } from "jspdf-autotable";
import {
  UNIDAD_CORTA,
  aNumero,
  calcularCobro,
  calcularPartida,
  calcularTotales,
  formatoDinero,
  formatoFecha,
  formatoNumero,
  sumarDias,
  textoMedida,
  totalCotizacion,
} from "./calculos";
import { listaMateriales } from "./materiales";
import { esFactura, type Documento, type Factura, type Negocio, type Pago } from "./tipos";

const PRIMARIO: [number, number, number] = [234, 88, 12]; // naranja
const OSCURO: [number, number, number] = [30, 41, 59];
const GRIS: [number, number, number] = [100, 116, 139];
const GRIS_CLARO: [number, number, number] = [148, 163, 184];
const VERDE: [number, number, number] = [21, 128, 61];
const MARGEN = 40;

/** Qué se genera: el documento (cotización o factura) o el recibo de un pago. */
export type QueGenerar = { tipo: "documento" } | { tipo: "recibo"; pagoId: string };
const DOCUMENTO: QueGenerar = { tipo: "documento" };

export const TEXTO_SIN_VALOR_FISCAL = "Documento sin valor fiscal";
const METODO: Record<string, string> = { Efectivo: "Efectivo", Transferencia: "Transferencia", Tarjeta: "Tarjeta", Otro: "Otro" };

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

function pagoDe(d: Documento, q: QueGenerar): Pago | undefined {
  return q.tipo === "recibo" && esFactura(d) ? d.pagos.find((p) => p.id === q.pagoId) : undefined;
}

export function numeroDe(d: Documento, q: QueGenerar = DOCUMENTO): string {
  return q.tipo === "recibo" ? (pagoDe(d, q)?.recibo ?? d.numero) : d.numero;
}

export function nombreArchivoPdf(d: Documento, q: QueGenerar = DOCUMENTO): string {
  const cliente = (d.cliente.nombre || "cliente")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
  return `${numeroDe(d, q)}-${cliente || "cliente"}.pdf`;
}

export function mensajeWhatsApp(d: Documento, negocio: Negocio, q: QueGenerar = DOCUMENTO): string {
  const m = d.config.moneda;
  const nombre = d.cliente.nombre.trim().split(/\s+/)[0] || "";
  const saludo = nombre ? `Hola ${nombre}` : "Hola";
  const de = negocio.nombre ? `, saludos de ${negocio.nombre}` : "";
  if (esFactura(d)) {
    const cobro = calcularCobro(totalCotizacion(d), d.pagos);
    if (q.tipo === "recibo") {
      const pago = pagoDe(d, q);
      return (
        `${saludo}${de}.\n\n` +
        `Recibimos tu pago de *${formatoDinero(pago?.monto ?? 0, m)}*. ¡Gracias! 🙌\n` +
        `Recibo: ${pago?.recibo ?? ""}` +
        (cobro.pendiente > 0 ? `. Balance pendiente: ${formatoDinero(cobro.pendiente, m)}.\n` : `. La factura quedó pagada.\n`) +
        `\nTe acabo de enviar el recibo en PDF.`
      );
    }
    return (
      `${saludo}${de}.\n\n` +
      `Aquí está tu factura *${d.numero}* por *${formatoDinero(cobro.total, m)}*.\n` +
      (cobro.pagado > 0 ? `Pagado: ${formatoDinero(cobro.pagado, m)}. ` : "") +
      (cobro.pendiente > 0 ? `Balance pendiente: *${formatoDinero(cobro.pendiente, m)}*.\n` : "¡Está pagada! Gracias.\n") +
      `\nTe acabo de enviar el PDF.`
    );
  }
  const t = calcularTotales(d.partidas, d.extras, d.config);
  return (
    `${saludo}${de}.\n\n` +
    `Aquí está tu cotización *${d.numero}* por un total de *${formatoDinero(t.total, m)}*.\n` +
    (t.anticipo > 0 && t.anticipo < t.total ? `Anticipo para empezar: ${formatoDinero(t.anticipo, m)}.\n` : "") +
    `\nTe acabo de enviar el PDF. Cualquier pregunta, a la orden.`
  );
}

/* ------------------------------------------------------------------ */

function encabezado(doc: jsPDF, negocio: Negocio, titulo: string, numero: string, lineasDerecha: string[]): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const y = MARGEN;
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

  const yLinea = y + alto + 14;
  doc.setDrawColor(...PRIMARIO);
  doc.setLineWidth(2);
  doc.line(MARGEN, yLinea, derecha, yLinea);
  return yLinea + 20;
}

function sinValorFiscal(doc: jsPDF, y: number): number {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...GRIS_CLARO);
  doc.text(TEXTO_SIN_VALOR_FISCAL, MARGEN, y - 6);
  return y + 6;
}

function bloqueCliente(doc: jsPDF, d: Documento, etiqueta: string, y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...GRIS);
  doc.text(etiqueta, MARGEN, y);
  y += 15;
  doc.setFontSize(12);
  doc.setTextColor(...OSCURO);
  doc.text(limpiar(d.cliente.nombre || "Cliente"), MARGEN, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  for (const linea of [
    d.cliente.rnc && `RNC / Cédula: ${d.cliente.rnc}`,
    d.cliente.telefono && `Tel.: ${d.cliente.telefono}`,
    d.cliente.direccion,
    d.cliente.nota && `Nota: ${d.cliente.nota}`,
  ].filter(Boolean) as string[]) {
    const partes = doc.splitTextToSize(limpiar(linea), derecha - MARGEN);
    doc.text(partes, MARGEN, y);
    y += partes.length * 12;
  }
  return y + 8;
}

function tablaPartidas(doc: jsPDF, d: Documento, y: number): number {
  const m = d.config.moneda;
  const dinero = (n: number) => formatoDinero(n, m);
  const filas: RowInput[] = [];
  const detalle = { fontSize: 8.5, textColor: GRIS, fontStyle: "normal" as const, cellPadding: { top: 0, bottom: 5, left: 5, right: 5 } };

  for (const p of d.partidas) {
    const r = calcularPartida(p);
    const titulo = p.descripcion?.trim() || p.tipo.nombre || "Trabajo";
    const precio = p.tipo.unidad === "global" ? dinero(r.precioUnitario) : `${dinero(r.precioUnitario)}/${UNIDAD_CORTA[p.tipo.unidad]}`;
    filas.push([
      { content: limpiar(titulo), styles: { fontStyle: "bold" } },
      limpiar(textoMedida(p)),
      limpiar(precio),
      dinero(r.trabajo),
    ]);
    const extra = [
      p.descripcion?.trim() && p.tipo.nombre && p.tipo.nombre !== titulo ? p.tipo.nombre : "",
      p.libre ? "" : (p.tipo.descripcion ?? "").trim(),
      d.desglosado && r.desglosable ? `Materiales ${dinero(r.materiales)} - Mano de obra ${dinero(r.manoObra)}` : "",
    ].filter(Boolean);
    if (extra.length) filas.push([{ content: limpiar(extra.join(". ")), colSpan: 4, styles: detalle }]);
    for (const a of r.adicionales) {
      if (a.cantidad <= 0) continue;
      filas.push([
        { content: limpiar(`   + ${a.nombre}`), styles: { textColor: OSCURO } },
        `${formatoNumero(a.cantidad)} ${UNIDAD_CORTA[a.unidad]}`,
        `${dinero(a.precio)}/${UNIDAD_CORTA[a.unidad]}`,
        dinero(a.subtotal),
      ]);
    }
  }
  const transporte = aNumero(d.extras.transporte);
  if (transporte > 0) filas.push([{ content: "Transporte", styles: { fontStyle: "bold" } }, "", "", dinero(transporte)]);
  for (const o of d.extras.otros) {
    const monto = aNumero(o.monto);
    if (monto > 0) filas.push([{ content: limpiar(o.descripcion || "Otro cargo"), styles: { fontStyle: "bold" } }, "", "", dinero(monto)]);
  }
  if (filas.length === 0) filas.push(["Sin partidas", "", "", dinero(0)]);

  autoTable(doc, {
    startY: y,
    head: [["Descripción", "Cantidad", "Precio", "Total"]],
    body: filas,
    margin: { left: MARGEN, right: MARGEN, bottom: 50 },
    theme: "plain",
    styles: { font: "helvetica", fontSize: 9.5, cellPadding: 5, textColor: OSCURO, valign: "middle" },
    headStyles: { fillColor: PRIMARIO, textColor: [255, 255, 255], fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: "auto" }, 1: { cellWidth: 110 }, 2: { cellWidth: 88, halign: "right" }, 3: { cellWidth: 88, halign: "right" } },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index >= 2) data.cell.styles.halign = "right";
    },
    willDrawCell: (data) => {
      // Línea fina arriba de cada partida (no de sus detalles ni adicionales).
      if (data.section === "body" && data.column.index === 0 && data.cell.styles.fontStyle === "bold" && data.row.index > 0) {
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.line(MARGEN, data.cell.y, doc.internal.pageSize.getWidth() - MARGEN, data.cell.y);
      }
    },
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

function lineasDeTotales(d: Documento): LineaTotal[] {
  const t = calcularTotales(d.partidas, d.extras, d.config);
  const dinero = (n: number) => formatoDinero(n, d.config.moneda);
  const l: LineaTotal[] = [["Subtotal", dinero(t.subtotal)]];
  if (t.descuento > 0) l.push([d.extras.descuentoTipo === "pct" ? `Descuento (${formatoNumero(Math.min(aNumero(d.extras.descuentoValor), 100))}%)` : "Descuento", `- ${dinero(t.descuento)}`]);
  if (d.config.itbisActivo) l.push([`ITBIS (${formatoNumero(d.config.itbisPct)}%)`, dinero(t.itbis)]);
  l.push(["TOTAL", dinero(t.total), "grande"]);
  return l;
}

function textoLargo(doc: jsPDF, titulo: string, lineasTexto: string[], y: number): number {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const altoPag = doc.internal.pageSize.getHeight();
  const lineas = lineasTexto.flatMap((l) => doc.splitTextToSize(limpiar(l), derecha - MARGEN) as string[]);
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

function materialesEnPdf(doc: jsPDF, d: Documento, negocio: Negocio, y: number): number {
  const lista = listaMateriales(d.partidas, negocio.rendimientos);
  if (!lista.length) return y;
  return textoLargo(
    doc,
    "Materiales estimados",
    lista.map((l) => `- ${formatoNumero(l.cantidad, 0)} ${l.unidad.toLowerCase() === l.nombre.toLowerCase() ? "" : `${l.unidad} - `}${l.nombre}`),
    y,
  );
}

function marcaAnulada(doc: jsPDF) {
  const paginas = doc.getNumberOfPages();
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(90);
    doc.setTextColor(239, 68, 68);
    const g = doc as unknown as { GState?: new (o: { opacity: number }) => unknown; setGState?: (g: unknown) => void };
    if (g.GState && g.setGState) g.setGState(new g.GState({ opacity: 0.18 }));
    doc.text("ANULADA", ancho / 2, alto / 2, { align: "center", angle: 30 });
    if (g.GState && g.setGState) g.setGState(new g.GState({ opacity: 1 }));
  }
}

function pie(doc: jsPDF, numero: string, sinValor: boolean) {
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;
  const altoPag = doc.internal.pageSize.getHeight();
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text(sinValor ? `${TEXTO_SIN_VALOR_FISCAL} - Generado con Cotizador Pro` : "Generado con Cotizador Pro", MARGEN, altoPag - 24);
    doc.text(`${numero} - Página ${i} de ${paginas}`, derecha, altoPag - 24, { align: "right" });
  }
}

/* ------------------------------------------------------------------ */

export function generarPdf(d: Documento, negocio: Negocio, q: QueGenerar = DOCUMENTO): Blob {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const dinero = (n: number) => formatoDinero(n, d.config.moneda);

  if (q.tipo === "recibo") {
    if (!esFactura(d)) throw new Error("Solo las facturas tienen recibos");
    generarRecibo(doc, d, negocio, q.pagoId);
  } else if (esFactura(d)) {
    const cobro = calcularCobro(totalCotizacion(d), d.pagos);
    const derechaLineas = [`Fecha: ${formatoFecha(d.fecha)}`];
    if (d.cotizacionNumero) derechaLineas.push(`Basada en ${d.cotizacionNumero}`);
    if (d.ncf?.trim()) derechaLineas.push(`NCF: ${d.ncf.trim()}`);
    let y = encabezado(doc, negocio, "FACTURA", d.numero, derechaLineas);
    if (!d.ncf?.trim()) y = sinValorFiscal(doc, y);
    y = bloqueCliente(doc, d, "FACTURAR A", y);
    y = tablaPartidas(doc, d, y);
    const lineas = lineasDeTotales(d);
    lineas.push(["Pagado", dinero(cobro.pagado), cobro.pagada ? "verde" : "fuerte"]);
    lineas.push([cobro.pagada ? "Pagada" : "Balance pendiente", dinero(cobro.pendiente), cobro.pagada ? "verde" : "fuerte"]);
    y = bloqueTotales(doc, lineas, y);
    if (d.pagos.length) {
      y += 10;
      autoTable(doc, {
        startY: y,
        head: [["Pagos recibidos", "Recibo", "Fecha", "Forma", "Monto"]],
        body: d.pagos.map((p) => [limpiar(p.nota || "Pago"), p.recibo, formatoFecha(p.fecha), METODO[p.metodo ?? ""] ?? "-", dinero(p.monto)]),
        margin: { left: MARGEN, right: MARGEN, bottom: 50 },
        theme: "plain",
        styles: { font: "helvetica", fontSize: 9, cellPadding: 4, textColor: OSCURO },
        headStyles: { textColor: GRIS, fontStyle: "bold", fontSize: 8.5 },
        columnStyles: { 4: { halign: "right" } },
        didParseCell: (data) => {
          if (data.section === "head" && data.column.index === 4) data.cell.styles.halign = "right";
        },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    }
    if (d.incluirMateriales) materialesEnPdf(doc, d, negocio, y);
  } else {
    let y = encabezado(doc, negocio, "COTIZACIÓN", d.numero, [`Fecha: ${formatoFecha(d.fecha)}`, `Válida hasta: ${formatoFecha(sumarDias(d.fecha, d.config.validezDias))}`]);
    y = bloqueCliente(doc, d, "PREPARADA PARA", y);
    y = tablaPartidas(doc, d, y);
    const t = calcularTotales(d.partidas, d.extras, d.config);
    const lineas = lineasDeTotales(d);
    if (t.anticipo > 0) lineas.push([`Anticipo (${formatoNumero(d.config.anticipoPct)}%)`, dinero(t.anticipo), "fuerte"], ["Balance al terminar", dinero(t.balance), "suave"]);
    y = bloqueTotales(doc, lineas, y);
    if (d.incluirMateriales) y = materialesEnPdf(doc, d, negocio, y);
    if (d.config.condiciones.trim()) textoLargo(doc, "Condiciones", d.config.condiciones.trim().split("\n"), y);
  }

  if (d.anulada) marcaAnulada(doc);
  const sinValor = q.tipo === "recibo" || (esFactura(d) && !d.ncf?.trim());
  pie(doc, numeroDe(d, q), sinValor);
  return doc.output("blob");
}

function generarRecibo(doc: jsPDF, f: Factura, negocio: Negocio, pagoId: string) {
  const pago = f.pagos.find((p) => p.id === pagoId);
  if (!pago) throw new Error("No existe ese pago");
  const dinero = (n: number) => formatoDinero(n, f.config.moneda);
  const hastaEste = f.pagos.slice(0, f.pagos.findIndex((p) => p.id === pago.id) + 1);
  const cobro = calcularCobro(totalCotizacion(f), hastaEste);
  const derecha = doc.internal.pageSize.getWidth() - MARGEN;

  let y = encabezado(doc, negocio, "RECIBO DE PAGO", pago.recibo, [`Fecha: ${formatoFecha(pago.fecha)}`, `Factura ${f.numero}`]);
  y = sinValorFiscal(doc, y);
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...GRIS);
  doc.text("Recibimos de:", MARGEN, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...OSCURO);
  doc.text(limpiar(f.cliente.nombre || "Cliente"), MARGEN + 90, y);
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
    limpiar(`Por concepto de: ${pago.nota || "pago"} de la factura ${f.numero}${f.cotizacionNumero ? ` (cotización ${f.cotizacionNumero})` : ""}.`),
    derecha - MARGEN,
  );
  doc.text(concepto, MARGEN, y);
  y += concepto.length * 14;
  if (pago.metodo) {
    doc.text(`Forma de pago: ${METODO[pago.metodo] ?? pago.metodo}`, MARGEN, y);
    y += 14;
  }
  y += 14;

  y = bloqueTotales(
    doc,
    [
      ["Total de la factura", dinero(cobro.total)],
      ["Pagado hasta hoy", dinero(cobro.pagado), "fuerte"],
      [cobro.pagada ? "Pagada" : "Balance pendiente", dinero(cobro.pendiente), cobro.pagada ? "verde" : "fuerte"],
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
}
