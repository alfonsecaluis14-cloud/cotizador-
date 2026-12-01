import { tiposDeOficio } from "./oficios";
import type { Borrador, Negocio, TipoTrabajo } from "./tipos";

/** Una plancha estándar de 4x8 pies mide 2.97 m². */
export const M2_POR_PLANCHA = 2.97;

export const CONDICIONES_EJEMPLO =
  "• El anticipo se paga antes de empezar el trabajo para comprar materiales.\n" +
  "• El balance se paga al terminar y entregar el trabajo.\n" +
  "• Cualquier trabajo adicional se cotiza aparte.\n" +
  "• El cliente debe tener el área despejada y con acceso a electricidad.";

export const NEGOCIO_VACIO: Negocio = {
  nombre: "",
  especialidad: "",
  whatsapp: "",
  zona: "",
  correo: "",
  rnc: "",
  logo: null,
  logoAncho: 0,
  logoAlto: 0,
  moneda: "RD$",
  itbisActivo: false,
  itbisPct: 18,
  anticipoPct: 50,
  validezDias: 15,
  condiciones: CONDICIONES_EJEMPLO,
};

/** Trabajos de Sheetrock de ejemplo (se usan en pruebas y como respaldo). */
export function tiposPorDefecto(): TipoTrabajo[] {
  return tiposDeOficio("sheetrock");
}

export function borradorVacio(): Borrador {
  return {
    cliente: { nombre: "", telefono: "", direccion: "", nota: "" },
    partidas: [],
    extras: { transporte: "", otros: [], descuentoTipo: "monto", descuentoValor: "" },
    desglosado: false,
  };
}
