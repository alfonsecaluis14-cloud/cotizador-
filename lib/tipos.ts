export type Moneda = "RD$" | "US$";
/** m2 = metro cuadrado · ml = metro lineal · und = por unidad (puntos, puertas, piezas…) */
export type Unidad = "m2" | "ml" | "und";
export type Estado = "Enviada" | "Aprobada" | "Rechazada";

/**
 * Material que se calcula aparte: planchas, galones, cajas, láminas…
 * Cada pieza cubre `cubre` unidades de trabajo (ej. una plancha 4×8 cubre 2.97 m²).
 * `capas` multiplica: caras de una división, manos de pintura…
 */
export interface Material {
  nombre: string; // en plural: "planchas", "galones", "cajas"
  cubre: number;
  capas: number;
}

export interface Negocio {
  nombre: string;
  especialidad: string;
  whatsapp: string;
  zona: string;
  correo: string;
  rnc?: string; // RNC o cédula, opcional (sale en los documentos)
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
  oficio?: string; // para agrupar en la lista: "Sheetrock", "Pintura"…
  unidad: Unidad;
  manoObra: number; // precio por unidad
  materiales: number; // precio por unidad
  material?: Material | null;
  /** @deprecated versión vieja (solo Sheetrock). Se convierte a `material` al leer. */
  planchasPorUnidad?: number | null;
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
  unidades?: string; // para trabajos por unidad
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

/** Pago recibido de una factura. Cada pago tiene su recibo. */
export interface Pago {
  id: string;
  recibo: string; // REC-0001
  fecha: string; // ISO
  monto: number;
  nota: string; // "Anticipo", "Balance"…
}

/** Factura SIN valor fiscal hecha a partir de una cotización. */
export interface Factura {
  numero: string; // FAC-0001
  fecha: string; // ISO
  pagos: Pago[];
}

export interface Cotizacion extends Borrador {
  id: string;
  numero: string; // COT-0001
  fecha: string; // ISO
  estado: Estado;
  config: ConfigCotizacion;
  total: number;
  factura?: Factura;
}
