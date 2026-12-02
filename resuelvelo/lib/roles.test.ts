import { describe, expect, it } from "vitest";
import { destinoDespuesDeEntrar, esRutaPrivada, rutaInicio } from "./roles";

describe("rutaInicio", () => {
  it("lleva a cada rol a su área", () => {
    expect(rutaInicio("client")).toBe("/cliente");
    expect(rutaInicio("tech")).toBe("/tecnico");
    expect(rutaInicio("admin")).toBe("/admin");
  });
  it("sin rol, a elegir rol", () => {
    expect(rutaInicio(null)).toBe("/bienvenida");
  });
});

describe("esRutaPrivada", () => {
  it.each(["/cliente", "/cliente/trabajos", "/tecnico", "/admin/tecnicos", "/bienvenida"])("%s es privada", (r) => {
    expect(esRutaPrivada(r)).toBe(true);
  });
  it.each(["/", "/entrar", "/tecnicos", "/clientes", "/administrar", "/sin-conexion"])("%s es pública", (r) => {
    expect(esRutaPrivada(r)).toBe(false);
  });
});

describe("destinoDespuesDeEntrar", () => {
  it("vuelve a la página de su área de donde venía", () => {
    expect(destinoDespuesDeEntrar("tech", "/tecnico/ganancias")).toBe("/tecnico/ganancias");
    expect(destinoDespuesDeEntrar("client", "/cliente?x=1")).toBe("/cliente?x=1");
  });
  it("no lo deja entrar al área de otro rol", () => {
    expect(destinoDespuesDeEntrar("client", "/admin")).toBe("/cliente");
    expect(destinoDespuesDeEntrar("tech", "/tecnicos")).toBe("/tecnico");
  });
  it("nunca manda a otro sitio web", () => {
    expect(destinoDespuesDeEntrar("client", "//malo.com/cliente")).toBe("/cliente");
    expect(destinoDespuesDeEntrar("client", "https://malo.com")).toBe("/cliente");
    expect(destinoDespuesDeEntrar("client", "/\\malo.com")).toBe("/cliente");
  });
  it("sin rol siempre a elegir rol", () => {
    expect(destinoDespuesDeEntrar(null, "/cliente")).toBe("/bienvenida");
  });
});
