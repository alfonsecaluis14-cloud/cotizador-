import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { aNumero, calcularPartida, calcularTotales, formatoDinero, formatoFecha, formatoNumero, sumarDias, textoMedida } from "./calculos";
import type { Cotizacion, Negocio } from "./tipos";

const PRIMARIO: [number, number, number] = [234, 88, 12]; // naranja construcción
const OSCURO: [number, number, number] = [30, 41, 59];
const GRIS: [number, number, number] = [100, 116, 139];
const MARGEN = 40;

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

export function nombreArchivoPdf(c: Cotizacion): string {
  const cliente = (c.cliente.nombre || "cliente")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
  return `${c.numero}-${cliente || "cliente"}.pdf`;
}

export function mensajeWhatsApp(c: Cotizacion, negocio: Negocio): string {
  const t = calcularTotales(c.partidas, c.extras, c.config);
  const nombre = c.cliente.nombre.trim().split(/\s+/)[0] || "";
  const saludo = nombre ? `Hola ${nombre}` : "Hola";
  const de = negocio.nombre ? `, saludos de ${negocio.nombre}` : "";
  return (
    `${saludo}${de}.\n\n` +
    `Aquí está tu cotización *${c.numero}* por un total de *${formatoDinero(t.total, c.config.moneda)}*.\n` +
    (t.anticipo > 0 && t.anticipo < t.total ? `Anticipo para empezar: ${formatoDinero(t.anticipo, c.config.moneda)}.\n` : "") +
    `\nTe acabo de enviar el PDF. Cualquier pregunta, a la orden.`
  );
}

export function generarPdf(c: Cotizacion, negocio: Negocio): Blob {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const anchoPag = doc.internal.pageSize.getWidth();
  const altoPag = doc.internal.pageSize.getHeight();
  const derecha = anchoPag - MARGEN;
  const m = c.config.moneda;
  const dinero = (n: number) => formatoDinero(n, m);

  // ---------- Encabezado ----------
  let y = MARGEN;
  let xTexto = MARGEN;
  let altoEncabezado = 0;
  if (negocio.logo && negocio.logoAncho > 0 && negocio.logoAlto > 0) {
    const escala = Math.min(110 / negocio.logoAncho, 70 / negocio.logoAlto);
    const w = negocio.logoAncho * escala;
    const h = negocio.logoAlto * escala;
    try {
      doc.addImage(negocio.logo, tipoImagen(negocio.logo), MARGEN, y, w, h);
      xTexto = MARGEN + w + 14;
      altoEncabezado = h;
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
    negocio.whatsapp && `WhatsApp: ${negocio.whatsapp}`,
    negocio.zona,
    negocio.correo,
  ].filter(Boolean) as string[]) {
    const partes = doc.splitTextToSize(limpiar(linea), anchoInfo);
    doc.text(partes, xTexto, yInfo);
    yInfo += partes.length * 12;
  }
  altoEncabezado = Math.max(altoEncabezado, yInfo - y - 8);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PRIMARIO);
  doc.text("COTIZACIÓN", derecha, y + 16, { align: "right" });
  doc.setFontSize(12);
  doc.setTextColor(...OSCURO);
  doc.text(c.numero, derecha, y + 34, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  doc.text(`Fecha: ${formatoFecha(c.fecha)}`, derecha, y + 50, { align: "right" });
  doc.text(`Válida hasta: ${formatoFecha(sumarDias(c.fecha, c.config.validezDias))}`, derecha, y + 63, { align: "right" });
  altoEncabezado = Math.max(altoEncabezado, 66);

  y += altoEncabezado + 14;
  doc.setDrawColor(...PRIMARIO);
  doc.setLineWidth(2);
  doc.line(MARGEN, y, derecha, y);
  y += 20;

  // ---------- Cliente ----------
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...GRIS);
  doc.text("PREPARADA PARA", MARGEN, y);
  y += 15;
  doc.setFontSize(12);
  doc.setTextColor(...OSCURO);
  doc.text(limpiar(c.cliente.nombre || "Cliente"), MARGEN, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS);
  for (const linea of [
    c.cliente.telefono && `Tel.: ${c.cliente.telefono}`,
    c.cliente.direccion,
    c.cliente.nota && `Nota: ${c.cliente.nota}`,
  ].filter(Boolean) as string[]) {
    const partes = doc.splitTextToSize(limpiar(linea), derecha - MARGEN);
    doc.text(partes, MARGEN, y);
    y += partes.length * 12;
  }
  y += 8;

  // ---------- Tabla de partidas ----------
  const desglosado = c.desglosado;
  const cabecera = desglosado
    ? ["Descripción", "Tipo", "Medida", "Planchas", "Materiales", "Mano de obra", "Total"]
    : ["Descripción", "Tipo", "Medida", "Planchas", "Precio"];
  const filas: string[][] = c.partidas.map((p) => {
    const r = calcularPartida(p);
    const base = [
      limpiar(p.descripcion || p.tipo.nombre),
      limpiar(p.tipo.nombre),
      limpiar(textoMedida(p)),
      r.planchas === null ? "-" : `~${formatoNumero(r.planchas, 0)}`,
    ];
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
      [3, { halign: "center", cellWidth: 52 }],
      ...columnasDinero.map((i) => [i, { halign: "right", cellWidth: desglosado ? 72 : 95 }]),
    ]),
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16;

  // ---------- Totales ----------
  const t = calcularTotales(c.partidas, c.extras, c.config);
  const lineasTotales: [string, string, boolean?][] = [["Subtotal", dinero(t.subtotal)]];
  if (t.descuento > 0) lineasTotales.push([c.extras.descuentoTipo === "pct" ? `Descuento (${formatoNumero(Math.min(aNumero(c.extras.descuentoValor), 100))}%)` : "Descuento", `- ${dinero(t.descuento)}`]);
  if (c.config.itbisActivo) lineasTotales.push([`ITBIS (${formatoNumero(c.config.itbisPct)}%)`, dinero(t.itbis)]);
  lineasTotales.push(["TOTAL", dinero(t.total), true]);
  const altoTotales = lineasTotales.length * 18 + 64;
  if (y + altoTotales > altoPag - 60) {
    doc.addPage();
    y = MARGEN;
  }
  const xEtiqueta = derecha - 230;
  for (const [etiqueta, valor, grande] of lineasTotales) {
    if (grande) {
      y += 6;
      doc.setFillColor(...PRIMARIO);
      doc.rect(xEtiqueta - 10, y - 15, derecha - xEtiqueta + 10, 26, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text(etiqueta, xEtiqueta, y + 3);
      doc.text(valor, derecha - 8, y + 3, { align: "right" });
      y += 28;
    } else {
      doc.setTextColor(...OSCURO);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(etiqueta, xEtiqueta, y);
      doc.text(valor, derecha - 8, y, { align: "right" });
      y += 18;
    }
  }
  if (t.anticipo > 0) {
    doc.setTextColor(...OSCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`Anticipo (${formatoNumero(c.config.anticipoPct)}%)`, xEtiqueta, y);
    doc.text(dinero(t.anticipo), derecha - 8, y, { align: "right" });
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...GRIS);
    doc.text("Balance al terminar", xEtiqueta, y);
    doc.text(dinero(t.balance), derecha - 8, y, { align: "right" });
    y += 16;
  }

  // ---------- Condiciones ----------
  if (c.config.condiciones.trim()) {
    y += 14;
    const lineas = doc.splitTextToSize(limpiar(c.config.condiciones.trim()), derecha - MARGEN);
    if (y + 20 + Math.min(lineas.length, 4) * 12 > altoPag - 60) {
      doc.addPage();
      y = MARGEN;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...OSCURO);
    doc.text("Condiciones", MARGEN, y);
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
  }

  // ---------- Pie en cada página ----------
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text("Cotización generada con Cotizador Pro", MARGEN, altoPag - 24);
    doc.text(`${c.numero} · Página ${i} de ${paginas}`, derecha, altoPag - 24, { align: "right" });
  }

  return doc.output("blob");
}
