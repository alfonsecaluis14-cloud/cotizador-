import { describe, expect, it } from "vitest";
import { listaMateriales, textoFerreteria } from "./materiales";
import type { Partida, TipoTrabajo } from "./tipos";

const techo: TipoTrabajo = { id: "t", nombre: "Techo", oficio: "Sheetrock", unidad: "m2", precio: 850, material: { nombre: "planchas", cubre: 2.97, capas: 1 }, desperdicioPct: 0 };
const division: TipoTrabajo = { ...techo, id: "d", nombre: "División", material: { nombre: "planchas", cubre: 2.97, capas: 2 } };
const pintura: TipoTrabajo = { id: "p", nombre: "Pintura", oficio: "Pintura", unidad: "m2", precio: 150, material: { nombre: "galones", cubre: 30, capas: 2 }, desperdicioPct: 0 };
const p = (tipo: TipoTrabajo, m2: string): Partida => ({ id: tipo.id, tipo, descripcion: "", modo: "directo", m2, largo: "", ancho: "", metros: "" });

describe("calculadora de materiales", () => {
  it("Sheetrock: lista completa", () => {
    const l = listaMateriales([p(techo, "20")]);
    const x = Object.fromEntries(l.map((i) => [i.unidad, i.cantidad]));
    expect(x).toEqual({ planchas: 7, parales: 16, canales: 7, rollos: 1, cubetas: 1, tornillos: 500 });
  });
  it("división de dos caras cuenta doble la plancha pero no la estructura", () => {
    const x = Object.fromEntries(listaMateriales([p(division, "10")]).map((i) => [i.unidad, i.cantidad]));
    expect(x.planchas).toBe(7); // 20 m² de plancha / 2.97
    expect(x.parales).toBe(8); // 10 m² de estructura × 0.8
  });
  it("rendimientos editables", () => {
    const x = Object.fromEntries(listaMateriales([p(techo, "20")], { paralesPorM2: 1, tornillosPorM2: 30 }).map((i) => [i.unidad, i.cantidad]));
    expect(x.parales).toBe(20);
    expect(x.tornillos).toBe(600);
  });
  it("otros oficios usan el material del servicio", () => {
    const l = listaMateriales([p(pintura, "45")]);
    expect(l).toEqual([{ nombre: "Galones", unidad: "galones", cantidad: 3 }]);
  });
  it("texto para WhatsApp", () => {
    const t = textoFerreteria({ numero: "COT-0001", cliente: { nombre: "Juan", telefono: "", direccion: "Los Prados", nota: "" }, partidas: [p(techo, "20")] });
    expect(t).toContain("COT-0001, Los Prados");
    expect(t).toContain("• 7 planchas - Planchas de Sheetrock 4×8");
    expect(textoFerreteria({ numero: "X", cliente: { nombre: "", telefono: "", direccion: "", nota: "" }, partidas: [] })).toBe("");
  });
});
