/** Fecha local como "AAAA-MM-DD". Nunca se guarda en UTC ni con hora. */
export type Fecha = string;

/** Todo el dinero se guarda en centavos enteros, para no arrastrar errores de decimales. */
export type Centavos = number;

/** 1 = primer cobro del ciclo, 2 = segundo cobro. */
export type NumeroCobro = 1 | 2;
export type Cuando = NumeroCobro | "ambas";

export type Frecuencia =
  /** Dos días del mes. Si el mes no tiene ese día se usa el último (31 = último día). */
  | { tipo: "dias"; dias: [number, number] }
  /** Cada 14 días contando desde un cobro conocido. */
  | { tipo: "catorce"; ancla: Fecha };

export type TipoPago = "fijo" | "deuda";

export interface PagoFijo {
  id: string;
  tipo: TipoPago;
  nombre: string;
  monto: Centavos;
  cuando: Cuando;
}

export interface Config {
  pais: string;
  frecuencia: Frecuencia;
  ingreso: Centavos;
  pagos: PagoFijo[];
  ahorro: Centavos;
}

export type Categoria =
  | "comida"
  | "mercado"
  | "transporte"
  | "casa"
  | "salud"
  | "familia"
  | "gustos"
  | "otro";

export interface Gasto {
  id: string;
  monto: Centavos;
  categoria: Categoria;
  fecha: Fecha;
}

export interface Extra {
  id: string;
  monto: Centavos;
  fecha: Fecha;
}

export interface PagoQuincena {
  id: string;
  tipo: TipoPago;
  nombre: string;
  monto: Centavos;
  pagado: boolean;
}

export interface Quincena {
  id: string;
  /** Día del cobro que abre la quincena. */
  inicio: Fecha;
  /** Primer día que se cuenta en Rinde (distinto de `inicio` si empezó a mitad). */
  desde: Fecha;
  proximoCobro: Fecha;
  numero: NumeroCobro;
  /** Lo que cobró o, si empezó a mitad, lo que le quedaba ese día. */
  ingreso: Centavos;
  ahorro: Centavos;
  pagos: PagoQuincena[];
  extras: Extra[];
  gastos: Gasto[];
  desdeMitad: boolean;
  /** Pagos que ya había hecho antes de empezar a mitad: no se vuelven a restar. */
  excluidos: string[];
  ahorroYaApartado: boolean;
}

export interface Reto {
  /** Fecha en que se hizo cada tarea, en orden. */
  hechas: Fecha[];
}

export interface Avisos {
  instalarOculto: boolean;
  ultimaCopia: Fecha | null;
  copiaPospuesta: Fecha | null;
}

export interface Estado {
  version: 1;
  config: Config | null;
  /** La última es la actual. */
  quincenas: Quincena[];
  reto: Reto;
  avisos: Avisos;
}
