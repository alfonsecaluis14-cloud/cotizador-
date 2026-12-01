export type Moneda = "RD$" | "US$";

/**
 * Unidad de cobro del servicio:
 * m2 = metro cuadrado · ml = metro lineal · und = por unidad · dia = por día · global = precio global (una sola vez)
 */
export type Unidad = "m2" | "ml" | "und" | "dia" | "global";
/** Unidades que puede tener un adicional. */
export type UnidadAdicional = "m2" | "ml" | "und";

export type EstadoCotizacion = "Borrador" | "Enviada" | "Aprobada" | "Rechazada";
/** Estado que se muestra (incluye los calculados). */
export type EstadoCotizacionVisible = EstadoCotizacion | "Vencida" | "Anulada";
export type EstadoFactura = "Borrador" | "Pendiente" | "Abonada" | "Pagada" | "Anulada";
/** @deprecated nombre viejo */
export type Estado = EstadoCotizacion;

export type MetodoPago = "Efectivo" | "Transferencia" | "Tarjeta" | "Otro" | "";

/**
 * Material que se calcula aparte (calculadora opcional, nunca sale en el PDF del cliente
 * salvo que el maestro lo pida): planchas, galones, cajas, láminas…
 * Cada pieza cubre `cubre` unidades de trabajo; `capas` multiplica (caras, manos).
 */
export interface Material {
  nombre: string; // en plural: "planchas", "galones", "cajas"
  cubre: number;
  capas: number;
}

/** Rendimientos de la calculadora de Sheetrock, por m² de trabajo. El maestro los puede editar. */
export interface RendimientosSheetrock {
  m2PorPlancha: number; // plancha 4×8 = 2.97 m²
  paralesPorM2: number;
  canalesPorM2: number;
  cintaMetrosPorM2: number;
  metrosPorRolloCinta: number;
  m2PorCubetaMasilla: number;
  tornillosPorM2: number;
}

export interface Numeracion {
  prefijoCot: string;
  inicioCot: number;
  prefijoFac: string;
  inicioFac: number;
}

export interface Negocio {
  nombre: string;
  especialidad: string;
  whatsapp: string;
  zona: string;
  correo: string;
  rnc?: string; // RNC o cédula, opcional
  logo: string | null; // data URL comprimido
  logoAncho: number;
  logoAlto: number;
  moneda: Moneda;
  itbisActivo: boolean;
  itbisPct: number;
  anticipoPct: number;
  validezDias: number;
  condiciones: string;
  numeracion?: Numeracion;
  rendimientos?: RendimientosSheetrock;
}

export interface Desglose {
  manoObra: number;
  materiales: number;
}

/** Adicional de un servicio: "Pintura" por m², "Luces LED" por unidad, "Cornisa" por metro lineal. */
export interface Adicional {
  id: string;
  nombre: string;
  unidad: UnidadAdicional;
  precio: number;
}

/** Servicio del catálogo. (Se llama TipoTrabajo por compatibilidad con la versión anterior.) */
export interface TipoTrabajo {
  id: string;
  nombre: string;
  oficio?: string; // categoría
  unidad: Unidad;
  /** Precio por unidad con TODO incluido. */
  precio?: number;
  /** Opcional: cuánto es materiales y cuánto mano de obra. Si existe, precio = suma. */
  desglose?: Desglose | null;
  /** Texto que sale en el PDF debajo del nombre. */
  descripcion?: string;
  adicionales?: Adicional[];
  /** false = oculto al cotizar. undefined = activo. */
  activo?: boolean;
  /** true = precio de ejemplo, todavía no lo ha cambiado el maestro. */
  ejemplo?: boolean;
  material?: Material | null;
  desperdicioPct: number;
  /** @deprecated versión 1: precio = manoObra + materiales × (1 + desperdicio). */
  manoObra?: number;
  /** @deprecated versión 1 */
  materiales?: number;
  /** @deprecated versión 0 (solo Sheetrock) */
  planchasPorUnidad?: number | null;
}
export type Servicio = TipoTrabajo;

/** Adicional marcado en una partida (copia, para que no cambie si se edita el catálogo). */
export interface AdicionalElegido {
  id: string;
  nombre: string;
  unidad: UnidadAdicional;
  precio: number;
  /** true = usa la misma medida de la partida (m² con m², metros con metros). */
  usarMedida: boolean;
  /** Cantidad escrita a mano cuando no usa la medida de la partida. */
  cantidad: string;
}

/** Las medidas se guardan como texto, tal como las escribe el usuario. */
export interface Partida {
  id: string;
  /** Copia del servicio al momento de elegirlo. En una partida libre, nombre y unidad los escribe el maestro. */
  tipo: TipoTrabajo;
  /** Trabajo escrito a mano, fuera del catálogo. */
  libre?: boolean;
  descripcion: string;
  modo: "directo" | "medidas";
  m2: string;
  largo: string;
  ancho: string;
  metros: string;
  unidades?: string; // und, días o cantidad del precio global
  /** Precio por unidad ajustado a mano en esta cotización. Vacío = precio del catálogo. */
  precioUnitario?: string;
  adicionales?: AdicionalElegido[];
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
  rnc?: string;
}

export interface Borrador {
  cliente: Cliente;
  partidas: Partida[];
  extras: Extras;
  desglosado: boolean;
  /** Agregar la lista de materiales al PDF (apagado por defecto). */
  incluirMateriales?: boolean;
}

/** Configuración que se congela dentro de cada documento. */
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
  nota: string; // "Anticipo", "Abono"…
  metodo?: MetodoPago;
}

/** Factura dentro de la cotización (versión anterior). Solo se usa para migrar. */
export interface FacturaVieja {
  numero: string;
  fecha: string;
  pagos: Pago[];
}

interface DocumentoBase extends Borrador {
  id: string;
  numero: string;
  fecha: string; // ISO
  config: ConfigCotizacion;
  total: number;
  /** Fecha en que se anuló. Un documento anulado no se borra y su número no se reusa. */
  anulada?: string;
}

export interface Cotizacion extends DocumentoBase {
  doc?: "cotizacion";
  estado: EstadoCotizacion;
  facturaId?: string;
  facturaNumero?: string;
  /** @deprecated versión anterior: la factura vivía dentro de la cotización. */
  factura?: FacturaVieja;
}

export interface Factura extends DocumentoBase {
  doc: "factura";
  cotizacionId?: string;
  cotizacionNumero?: string;
  /** false = se puede editar todavía. */
  emitida: boolean;
  ncf?: string;
  pagos: Pago[];
}

export type Documento = Cotizacion | Factura;

export function esFactura(d: Documento): d is Factura {
  return d.doc === "factura";
}
