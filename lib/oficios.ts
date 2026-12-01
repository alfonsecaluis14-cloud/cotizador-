import { nuevoId } from "./id";
import type { Adicional, Material, TipoTrabajo, Unidad, UnidadAdicional } from "./tipos";

/** Categorías de servicios. "Otro" para lo que no encaje. */
export const CATEGORIAS = [
  "Sheetrock",
  "Pintura",
  "Electricidad",
  "Plafones",
  "Impermeabilización",
  "Cerámica y porcelanato",
  "Plomería",
  "Albañilería",
  "Ebanistería",
  "Aluminio y herrería",
  "Otro",
] as const;

/** Nombres viejos de categorías → los de ahora. */
const ALIAS: Record<string, string> = {
  "plafon pvc": "Plafones",
  "plafón pvc": "Plafones",
  "aluminio, vidrio y herreria": "Aluminio y herrería",
  "aluminio, vidrio y herrería": "Aluminio y herrería",
};

export function normalizarCategoria(c: string | undefined): string {
  const s = (c ?? "").trim();
  if (!s) return "Otro";
  const alias = ALIAS[s.toLowerCase()];
  if (alias) return alias;
  const exacta = CATEGORIAS.find((x) => x.toLowerCase() === s.toLowerCase());
  return exacta ?? s;
}

/**
 * Servicios de EJEMPLO por oficio. Precio por unidad con todo incluido (materiales + mano de obra).
 * Son números redondos para que el maestro vea cómo funciona: salen marcados "Ejemplo: pon tu precio".
 */
type Ad = [nombre: string, unidad: UnidadAdicional, precio: number];
type Plantilla = [nombre: string, unidad: Unidad, precio: number, descripcion: string, adicionales: Ad[], material: Material | null, desperdicioPct: number];

export interface Oficio {
  id: string;
  nombre: (typeof CATEGORIAS)[number];
  emoji: string;
  descripcion: string;
  servicios: Plantilla[];
}

const planchas = (capas = 1): Material => ({ nombre: "planchas", cubre: 2.97, capas }); // 4×8 pies
const galones = (cubre: number, manos = 2): Material => ({ nombre: "galones", cubre, capas: manos });

export const OFICIOS: Oficio[] = [
  {
    id: "sheetrock",
    nombre: "Sheetrock",
    emoji: "🧱",
    descripcion: "Techos, paredes, divisiones",
    servicios: [
      ["Techo de Sheetrock", "m2", 850, "Estructura metálica, planchas de 1/2\", cinta, masilla y lijado. Listo para pintar.", [["Pintura", "m2", 150], ["Luces LED empotradas", "und", 1200], ["Cornisa", "ml", 350]], planchas(1), 10],
      ["Pared de Sheetrock una cara", "m2", 750, "Estructura metálica, planchas de 1/2\", cinta y masilla.", [["Pintura", "m2", 150], ["Aislante acústico", "m2", 250]], planchas(1), 10],
      ["División dos caras", "m2", 1400, "Estructura metálica con planchas por ambas caras, cinta y masilla.", [["Pintura (dos caras)", "m2", 300], ["Hueco y marco de puerta", "und", 3500]], planchas(2), 10],
      ["Masilla y pintura", "m2", 250, "Resane, masilla y pintura sobre Sheetrock existente.", [], null, 0],
      ["Cornisa o moldura", "ml", 350, "Cornisa de Sheetrock instalada y terminada.", [], null, 5],
    ],
  },
  {
    id: "pintura",
    nombre: "Pintura",
    emoji: "🎨",
    descripcion: "Interior, exterior, puertas",
    servicios: [
      ["Pintura interior (2 manos)", "m2", 150, "Limpieza, sellador y dos manos de pintura.", [["Empaste", "m2", 120], ["Pintura de puertas", "und", 1200]], galones(30, 2), 5],
      ["Pintura exterior (2 manos)", "m2", 220, "Limpieza, sellador y dos manos de pintura para exterior.", [["Andamio (por día)", "und", 1500]], galones(25, 2), 5],
      ["Pintura de puerta", "und", 1800, "Lijado y pintura de puerta por ambas caras.", [], null, 0],
    ],
  },
  {
    id: "electricidad",
    nombre: "Electricidad",
    emoji: "⚡",
    descripcion: "Puntos, tomas, lámparas, paneles",
    servicios: [
      ["Punto eléctrico (salida)", "und", 2700, "Tubería, cable y caja para una salida nueva.", [["Cable extra (por metro)", "ml", 60]], null, 0],
      ["Tomacorriente / interruptor", "und", 1400, "Suministro e instalación.", [], null, 0],
      ["Instalación de lámpara", "und", 700, "Instalación de lámpara suministrada por el cliente.", [], null, 0],
      ["Panel de breakers", "und", 8000, "Suministro e instalación de panel con sus breakers.", [], null, 0],
      ["Revisión eléctrica general", "global", 3500, "Revisión completa de la instalación con informe.", [], null, 0],
    ],
  },
  {
    id: "plafones",
    nombre: "Plafones",
    emoji: "🏠",
    descripcion: "PVC y losetas",
    servicios: [
      ["Plafón de PVC", "m2", 1000, "Estructura y láminas de PVC instaladas.", [["Moldura de PVC", "ml", 200], ["Luces LED empotradas", "und", 1200]], { nombre: "láminas", cubre: 1.5, capas: 1 }, 10],
      ["Plafón de losetas 2×2", "m2", 850, "Suspensión metálica y losetas.", [["Panel LED 2×2", "und", 1800]], { nombre: "losetas", cubre: 0.37, capas: 1 }, 5],
    ],
  },
  {
    id: "impermeabilizacion",
    nombre: "Impermeabilización",
    emoji: "☔",
    descripcion: "Techos y terrazas",
    servicios: [
      ["Impermeabilización asfáltica", "m2", 650, "Limpieza, primer y manto asfáltico.", [["Reparación de grietas", "m2", 80]], { nombre: "rollos", cubre: 10, capas: 1 }, 10],
      ["Impermeabilizante acrílico (2 manos)", "m2", 320, "Limpieza y dos manos de impermeabilizante acrílico.", [], { nombre: "cubetas", cubre: 20, capas: 2 }, 5],
    ],
  },
  {
    id: "ceramica",
    nombre: "Cerámica y porcelanato",
    emoji: "🔲",
    descripcion: "Pisos y paredes",
    servicios: [
      ["Piso de cerámica", "m2", 1000, "Material, pegamento, instalación y fragüe.", [["Zócalo", "ml", 270], ["Remover piso viejo", "m2", 150]], { nombre: "cajas", cubre: 1.44, capas: 1 }, 10],
      ["Piso de porcelanato 60×60", "m2", 1450, "Material, pegamento, instalación y fragüe.", [["Zócalo", "ml", 300], ["Nivelación de piso", "m2", 250]], { nombre: "cajas", cubre: 1.44, capas: 1 }, 10],
      ["Revestimiento de pared", "m2", 1200, "Material, pegamento, instalación y fragüe.", [], { nombre: "cajas", cubre: 1.5, capas: 1 }, 10],
    ],
  },
  {
    id: "plomeria",
    nombre: "Plomería",
    emoji: "🚰",
    descripcion: "Salidas, sanitarios, desagües",
    servicios: [
      ["Salida de agua", "und", 3300, "Tubería y conexión para una salida nueva.", [], null, 0],
      ["Instalación de inodoro", "und", 2500, "Instalación de inodoro suministrado por el cliente.", [], null, 0],
      ["Instalación de lavamanos", "und", 2000, "Instalación de lavamanos suministrado por el cliente.", [], null, 0],
      ["Tubería de desagüe", "ml", 650, "Suministro e instalación.", [], null, 5],
    ],
  },
  {
    id: "albanileria",
    nombre: "Albañilería",
    emoji: "🏗️",
    descripcion: "Block, pañete, pisos, por día",
    servicios: [
      ["Muro de block de 6\"", "m2", 1500, "Block, mortero y mano de obra.", [["Pañete (ambas caras)", "m2", 500]], { nombre: "blocks", cubre: 0.08, capas: 1 }, 5],
      ["Pañete (repello)", "m2", 450, "Mortero y mano de obra.", [], null, 5],
      ["Piso de hormigón", "m2", 650, "Hormigón y mano de obra.", [], null, 5],
      ["Ayudante", "dia", 1800, "Ayudante por día de trabajo.", [], null, 0],
    ],
  },
  {
    id: "ebanisteria",
    nombre: "Ebanistería",
    emoji: "🪚",
    descripcion: "Closets, cocinas, puertas",
    servicios: [
      ["Closet", "ml", 14000, "Closet en melamina con puertas y herrajes.", [], null, 0],
      ["Gabinete de cocina", "ml", 20000, "Gabinetes altos y bajos en melamina.", [], null, 0],
      ["Instalación de puerta", "und", 2500, "Instalación de puerta suministrada por el cliente.", [], null, 0],
    ],
  },
  {
    id: "aluminio",
    nombre: "Aluminio y herrería",
    emoji: "🪟",
    descripcion: "Ventanas, verjas, puertas",
    servicios: [
      ["Ventana de aluminio", "m2", 6000, "Ventana corrediza con vidrio, instalada.", [], null, 0],
      ["Verja / balcón", "m2", 5500, "Herrería pintada e instalada.", [], null, 0],
      ["Puerta de hierro", "und", 20000, "Puerta de hierro pintada e instalada.", [], null, 0],
    ],
  },
];

export function buscarOficio(id: string): Oficio | undefined {
  return OFICIOS.find((o) => o.id === id);
}

function crearAdicionales(lista: Ad[]): Adicional[] {
  return lista.map(([nombre, unidad, precio]) => ({ id: nuevoId(), nombre, unidad, precio }));
}

/** Crea los servicios de ejemplo de un oficio (con ids nuevos), marcados como ejemplo. */
export function tiposDeOficio(id: string): TipoTrabajo[] {
  const o = buscarOficio(id);
  if (!o) return [];
  return o.servicios.map(([nombre, unidad, precio, descripcion, adicionales, material, desperdicioPct]) => ({
    id: nuevoId(),
    nombre,
    oficio: o.nombre,
    unidad,
    precio,
    desglose: null,
    descripcion,
    adicionales: crearAdicionales(adicionales),
    activo: true,
    ejemplo: true,
    material: material ? { ...material } : null,
    desperdicioPct,
  }));
}

/** Servicio nuevo, vacío. */
export function servicioNuevo(categoria = "Otro"): TipoTrabajo {
  return { id: nuevoId(), nombre: "", oficio: categoria, unidad: "m2", precio: 0, desglose: null, descripcion: "", adicionales: [], activo: true, material: null, desperdicioPct: 0 };
}
