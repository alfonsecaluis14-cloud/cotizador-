export type Moneda = "RD$" | "US$";
export type Unidad = "m2" | "ml";
export type Estado = "Enviada" | "Aprobada" | "Rechazada";

export interface Negocio {
  nombre: string;
  especialidad: string;
  whatsapp: string;
  zona: string;
  correo: string;
  logo: string | null; // data URL comprimido
  logoAncho: number;
  logoAlto: number;
  moneda: Moneda;
  itbisActivo: boolean;
  itbisPct: number;
  anticipoPct: number;
  validezDias: number;
  condiciones: string;
}

export interface TipoTrabajo {
  id: string;
  nombre: string;
  unidad: Unidad;
  manoObra: number; // precio por unidad
  materiales: number; // precio por unidad
  planchasPorUnidad: number | null;
  desperdicioPct: number;
}

/** Las medidas se guardan como texto, tal como las escribe el usuario. */
export interface Partida {
  id: string;
  tipo: TipoTrabajo; // copia del tipo al momento de elegirlo
  descripcion: string;
  modo: "directo" | "medidas";
  m2: string;
  largo: string;
  ancho: string;
  metros: string;
}

export interface OtroCargo {
  id: string;
  descripcion: string;
  monto: string;
}

export interface Extras {
  transporte: string;
  otros: OtroCargo[];
  descuentoTipo: "monto" | "pct";
  descuentoValor: string;
}

export interface Cliente {
  nombre: string;
  telefono: string;
  direccion: string;
  nota: string;
}

export interface Borrador {
  cliente: Cliente;
  partidas: Partida[];
  extras: Extras;
  desglosado: boolean;
}

/** Configuración que se congela dentro de cada cotización. */
export interface ConfigCotizacion {
  moneda: Moneda;
  itbisActivo: boolean;
  itbisPct: number;
  anticipoPct: number;
  validezDias: number;
  condiciones: string;
}

export interface Cotizacion extends Borrador {
  id: string;
  numero: string; // COT-0001
  fecha: string; // ISO
  estado: Estado;
  config: ConfigCotizacion;
  total: number;
}
