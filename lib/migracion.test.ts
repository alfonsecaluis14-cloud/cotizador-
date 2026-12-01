import { describe, expect, it } from "vitest";
import { calcularPartida, totalCotizacion } from "./calculos";
import { mayorNumeroUsado, migrarDocumentos, migrarServicios } from "./migracion";
import type { Cotizacion, TipoTrabajo } from "./tipos";

let n = 0;
const id = () => `nuevo-${++n}`;

const tipoV1: TipoTrabajo = { id: "t", nombre: "Techo", unidad: "m2", manoObra: 350, materiales: 450, material: { nombre: "planchas", cubre: 2.97, capas: 1 }, desperdicioPct: 10 };
const tipoV0: TipoTrabajo = { id: "v", nombre: "División", unidad: "m2", manoObra: 550, materiales: 750, planchasPorUnidad: 2 / 2.97, desperdicioPct: 10 };
const config = { moneda: "RD$" as const, itbisActivo: false, itbisPct: 18, anticipoPct: 50, validezDias: 15, condiciones: "" };
const extras = { transporte: "", otros: [], descuentoTipo: "monto" as const, descuentoValor: "" };

function cot(numero: string, conFactura: boolean): Cotizacion {
  const c: Cotizacion = {
    id: numero, numero, fecha: "2026-11-20T12:00:00Z", estado: "Aprobada", config, extras, desglosado: false, total: 14449.5,
    cliente: { nombre: "Juan", telefono: "", direccion: "", nota: "" },
    partidas: [{ id: "p", tipo: tipoV1, descripcion: "Techo sala", modo: "medidas", m2: "", largo: "4.5", ancho: "3.8", metros: "" }],
  };
  if (conFactura) c.factura = { numero: "FAC-0003", fecha: "2026-11-21T12:00:00Z", pagos: [{ id: "x", recibo: "REC-0001", fecha: "2026-11-21T12:00:00Z", monto: 7000, nota: "Anticipo" }] };
  return c;
}

describe("migración a la versión 2", () => {
  it("los tipos de trabajo pasan a servicios sin cambiar el precio", () => {
    const [a, b] = migrarServicios([tipoV1, tipoV0]);
    expect(a.precio).toBe(845);
    expect(a.desglose).toEqual({ manoObra: 350, materiales: 495 });
    expect(b.precio).toBe(1375);
    expect(b.material).toEqual({ nombre: "planchas", cubre: 2.97, capas: 2 });
    expect(a.activo).toBe(true);
    expect(a.adicionales).toEqual([]);
  });

  it("la factura que vivía dentro de la cotización pasa a ser documento propio", () => {
    const { cotizaciones, facturas } = migrarDocumentos([cot("COT-0001", true), cot("COT-0002", false)], [], id);
    expect(cotizaciones).toHaveLength(2);
    expect(cotizaciones[0]).not.toHaveProperty("factura");
    expect(cotizaciones[0].numero).toBe("COT-0001");
    expect(cotizaciones[0].facturaNumero).toBe("FAC-0003");
    expect(facturas).toHaveLength(1);
    expect(facturas[0]).toMatchObject({ doc: "factura", numero: "FAC-0003", cotizacionNumero: "COT-0001", emitida: true });
    expect(facturas[0].pagos[0]).toMatchObject({ recibo: "REC-0001", monto: 7000, metodo: "" });
    expect(cotizaciones[0].facturaId).toBe(facturas[0].id);
  });

  it("los totales de las cotizaciones viejas no cambian", () => {
    const { cotizaciones } = migrarDocumentos([cot("COT-0001", false)], [], id);
    expect(totalCotizacion(cotizaciones[0])).toBe(14449.5);
    expect(calcularPartida(cotizaciones[0].partidas[0]).subtotal).toBeCloseTo(14449.5);
  });

  it("es seguro correrla dos veces", () => {
    const una = migrarDocumentos([cot("COT-0001", true)], [], id);
    const dos = migrarDocumentos(una.cotizaciones, una.facturas, id);
    expect(dos.facturas).toHaveLength(1);
    expect(dos.cotizaciones[0].facturaId).toBe(una.facturas[0].id);
  });

  it("aguanta datos dañados", () => {
    const { cotizaciones } = migrarDocumentos([null as never, { ...cot("COT-0009", false), estado: "Rara" as never }], [], id);
    expect(cotizaciones).toHaveLength(1);
    expect(cotizaciones[0].estado).toBe("Enviada");
    expect(migrarServicios(null as never)).toEqual([]);
  });

  it("número más alto usado", () => {
    expect(mayorNumeroUsado(["FAC-0003", "FACT-0012", undefined, "COT-0002"])).toBe(12);
  });
});

describe("respaldos de Obrix y de Cotizador Pro", async () => {
  const { validarRespaldo } = await import("./storage");
  const base = { tipos: [tipoV1], cotizaciones: [cot("COT-0001", true)], contador: 1 };
  it("acepta el respaldo viejo (cotizador-pro) y lo convierte", () => {
    const r = validarRespaldo({ app: "cotizador-pro", ...base }, id)!;
    expect(r.app).toBe("obrix");
    expect(r.facturas[0].numero).toBe("FAC-0003");
    expect(r.cotizaciones[0].numero).toBe("COT-0001");
    expect(r.tipos[0].precio).toBe(845);
  });
  it("acepta el respaldo nuevo (obrix)", () => {
    expect(validarRespaldo({ app: "obrix", ...base }, id)?.app).toBe("obrix");
  });
  it("rechaza archivos que no son respaldos", () => {
    expect(validarRespaldo({ app: "otra-app", ...base }, id)).toBeNull();
    expect(validarRespaldo("hola", id)).toBeNull();
  });
});
