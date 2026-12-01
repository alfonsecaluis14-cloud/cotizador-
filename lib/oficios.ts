import { nuevoId } from "./id";
import type { Material, TipoTrabajo, Unidad } from "./tipos";

/**
 * Catálogo de oficios con trabajos de EJEMPLO.
 * Los precios son números redondos para que el instalador vea cómo funciona;
 * la app le pide que ponga los suyos.
 */

type Plantilla = [nombre: string, unidad: Unidad, manoObra: number, materiales: number, material: Material | null, desperdicioPct: number];

export interface Oficio {
  id: string;
  nombre: string;
  emoji: string;
  descripcion: string;
  trabajos: Plantilla[];
}

const planchas = (capas = 1): Material => ({ nombre: "planchas", cubre: 2.97, capas }); // 4×8 pies
const galones = (cubre: number, manos = 2): Material => ({ nombre: "galones", cubre, capas: manos });

export const OFICIOS: Oficio[] = [
  {
    id: "sheetrock",
    nombre: "Sheetrock",
    emoji: "🧱",
    descripcion: "Techos, paredes, divisiones, plafón",
    trabajos: [
      ["Techo de Sheetrock", "m2", 350, 450, planchas(1), 10],
      ["Pared una cara", "m2", 300, 400, planchas(1), 10],
      ["División dos caras", "m2", 550, 750, planchas(2), 10],
      ["Plafón / cielo falso", "m2", 300, 500, { nombre: "losetas", cubre: 0.37, capas: 1 }, 5],
      ["Masilla y pintura", "m2", 150, 100, null, 0],
      ["Cornisa o moldura", "ml", 200, 150, null, 5],
    ],
  },
  {
    id: "pintura",
    nombre: "Pintura",
    emoji: "🎨",
    descripcion: "Interior, exterior, sellador, empaste",
    trabajos: [
      ["Pintura interior (2 manos)", "m2", 80, 70, galones(30, 2), 5],
      ["Pintura exterior (2 manos)", "m2", 120, 100, galones(25, 2), 5],
      ["Sellador / primer", "m2", 40, 40, galones(35, 1), 5],
      ["Empaste / masilla", "m2", 120, 80, null, 0],
      ["Pintura de puerta", "und", 1200, 600, null, 0],
    ],
  },
  {
    id: "ceramica",
    nombre: "Cerámica y porcelanato",
    emoji: "🔲",
    descripcion: "Pisos, paredes, zócalo",
    trabajos: [
      ["Piso de cerámica", "m2", 350, 600, { nombre: "cajas", cubre: 1.44, capas: 1 }, 10],
      ["Piso de porcelanato 60×60", "m2", 450, 900, { nombre: "cajas", cubre: 1.44, capas: 1 }, 10],
      ["Revestimiento de pared", "m2", 450, 700, { nombre: "cajas", cubre: 1.5, capas: 1 }, 10],
      ["Zócalo", "ml", 120, 150, null, 10],
      ["Remover piso viejo", "m2", 150, 0, null, 0],
    ],
  },
  {
    id: "pvc",
    nombre: "Plafón PVC",
    emoji: "🏠",
    descripcion: "Techos de PVC y molduras",
    trabajos: [
      ["Techo de PVC", "m2", 350, 650, { nombre: "láminas", cubre: 1.5, capas: 1 }, 10],
      ["Moldura / perfil de PVC", "ml", 80, 120, null, 5],
    ],
  },
  {
    id: "electricidad",
    nombre: "Electricidad",
    emoji: "⚡",
    descripcion: "Puntos, tomas, lámparas, paneles",
    trabajos: [
      ["Punto eléctrico (salida)", "und", 1500, 1200, null, 0],
      ["Tomacorriente / interruptor", "und", 800, 600, null, 0],
      ["Instalación de lámpara", "und", 700, 0, null, 0],
      ["Panel de breakers", "und", 3500, 4500, null, 0],
      ["Canalización (tubería)", "ml", 150, 120, null, 5],
    ],
  },
  {
    id: "plomeria",
    nombre: "Plomería",
    emoji: "🚰",
    descripcion: "Salidas de agua, sanitarios, desagües",
    trabajos: [
      ["Salida de agua", "und", 1800, 1500, null, 0],
      ["Instalación de inodoro", "und", 2500, 0, null, 0],
      ["Instalación de lavamanos", "und", 2000, 0, null, 0],
      ["Tubería de desagüe", "ml", 300, 350, null, 5],
      ["Instalación de calentador", "und", 3000, 0, null, 0],
    ],
  },
  {
    id: "albanileria",
    nombre: "Albañilería",
    emoji: "🏗️",
    descripcion: "Block, pañete, pisos de hormigón",
    trabajos: [
      ["Muro de block de 6\"", "m2", 600, 900, { nombre: "blocks", cubre: 0.08, capas: 1 }, 5],
      ["Pañete (repello)", "m2", 250, 200, null, 5],
      ["Piso de hormigón", "m2", 300, 350, null, 5],
      ["Fino de techo", "m2", 280, 300, null, 5],
    ],
  },
  {
    id: "impermeabilizacion",
    nombre: "Impermeabilización",
    emoji: "☔",
    descripcion: "Techos y terrazas",
    trabajos: [
      ["Impermeabilización asfáltica", "m2", 250, 350, { nombre: "rollos", cubre: 10, capas: 1 }, 10],
      ["Impermeabilizante acrílico (2 manos)", "m2", 120, 180, { nombre: "cubetas", cubre: 20, capas: 2 }, 5],
    ],
  },
  {
    id: "ebanisteria",
    nombre: "Ebanistería",
    emoji: "🪚",
    descripcion: "Closets, cocinas, puertas",
    trabajos: [
      ["Closet", "ml", 6000, 8000, null, 0],
      ["Gabinete de cocina", "ml", 8000, 12000, null, 0],
      ["Instalación de puerta", "und", 2500, 0, null, 0],
    ],
  },
  {
    id: "aluminio",
    nombre: "Aluminio, vidrio y herrería",
    emoji: "🪟",
    descripcion: "Ventanas, puertas, verjas",
    trabajos: [
      ["Ventana de aluminio", "m2", 2500, 3500, null, 0],
      ["Verja / balcón", "m2", 2000, 3500, null, 0],
      ["Puerta de hierro", "und", 8000, 12000, null, 0],
    ],
  },
];

export function buscarOficio(id: string): Oficio | undefined {
  return OFICIOS.find((o) => o.id === id);
}

/** Crea los tipos de trabajo de un oficio (con ids nuevos). */
export function tiposDeOficio(id: string): TipoTrabajo[] {
  const o = buscarOficio(id);
  if (!o) return [];
  return o.trabajos.map(([nombre, unidad, manoObra, materiales, material, desperdicioPct]) => ({
    id: nuevoId(),
    nombre,
    oficio: o.nombre,
    unidad,
    manoObra,
    materiales,
    material: material ? { ...material } : null,
    desperdicioPct,
  }));
}
