import { nuevoId } from "./id";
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
  especialidad: "Instalación de Sheetrock",
  whatsapp: "",
  zona: "",
  correo: "",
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

export function tiposPorDefecto(): TipoTrabajo[] {
  const una = 1 / M2_POR_PLANCHA;
  const dos = 2 / M2_POR_PLANCHA;
  return [
    { id: nuevoId(), nombre: "Techo de Sheetrock", unidad: "m2", manoObra: 350, materiales: 450, planchasPorUnidad: una, desperdicioPct: 10 },
    { id: nuevoId(), nombre: "Pared una cara", unidad: "m2", manoObra: 300, materiales: 400, planchasPorUnidad: una, desperdicioPct: 10 },
    { id: nuevoId(), nombre: "División dos caras", unidad: "m2", manoObra: 550, materiales: 750, planchasPorUnidad: dos, desperdicioPct: 10 },
    { id: nuevoId(), nombre: "Plafón / cielo falso", unidad: "m2", manoObra: 300, materiales: 500, planchasPorUnidad: null, desperdicioPct: 5 },
    { id: nuevoId(), nombre: "Masilla y pintura", unidad: "m2", manoObra: 150, materiales: 100, planchasPorUnidad: null, desperdicioPct: 0 },
    { id: nuevoId(), nombre: "Cornisa o moldura", unidad: "ml", manoObra: 200, materiales: 150, planchasPorUnidad: null, desperdicioPct: 5 },
  ];
}

export function borradorVacio(): Borrador {
  return {
    cliente: { nombre: "", telefono: "", direccion: "", nota: "" },
    partidas: [],
    extras: { transporte: "", otros: [], descuentoTipo: "monto", descuentoValor: "" },
    desglosado: false,
  };
}
