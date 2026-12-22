import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { cambiar, leer } from "./db";
import { ejemplo } from "./ejemplo";
import { crearCopia, estadoVacio, leerCopia } from "./estado";

it("guarda y lee, sin perder cambios simultáneos", async () => {
  expect(await leer()).toEqual(estadoVacio());
  await Promise.all(
    ["2026-01-01", "2026-01-02"].map((f) => cambiar((e) => ({ ...e, reto: { hechas: [...e.reto.hechas, f] } }))),
  );
  expect((await leer()).reto.hechas).toHaveLength(2);
});

it("exportar e importar devuelve lo mismo", () => {
  const e = ejemplo("normal", "2026-03-04");
  expect(leerCopia(crearCopia(e))).toEqual(e);
});

it("rechaza archivos dañados o ajenos", () => {
  const roto = (cambio: (e: any) => void) => {
    const x = JSON.parse(crearCopia(ejemplo("normal", "2026-03-04")));
    cambio(x);
    return () => leerCopia(JSON.stringify(x));
  };
  expect(() => leerCopia("hola")).toThrow();
  expect(() => leerCopia("{}")).toThrow();
  expect(roto((x) => (x.app = "otra"))).toThrow();
  expect(roto((x) => (x.estado.config = null))).toThrow();
  expect(roto((x) => (x.estado.quincenas = []))).toThrow();
  expect(roto((x) => (x.estado.quincenas[0].ingreso = "20"))).toThrow();
  expect(roto((x) => (x.estado.quincenas[0].gastos[0].monto = -5))).toThrow();
  expect(roto((x) => (x.estado.quincenas[0].gastos[0].fecha = "2026-02-30"))).toThrow();
  expect(roto((x) => (x.estado.quincenas[0].gastos[0].categoria = "x"))).toThrow();
});
