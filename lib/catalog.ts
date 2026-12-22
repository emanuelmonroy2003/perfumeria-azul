export type FamilyId = "frescos" | "florales" | "amaderados" | "orientales" | "sets";

export type ProductOption = {
  id: string;
  label: string;
  price: number;
  stock: number;
  cost?: number;
};

export type OlfactiveNotes = {
  top: string[];
  heart: string[];
  base: string[];
};

export type Product = {
  id: string;
  name: string;
  concentration: string;
  family: FamilyId;
  olfactiveFamily: string;
  tagline: string;
  description: string;
  notes: OlfactiveNotes;
  options: ProductOption[];
  image: string;
  imageAlt: string;
  badge?: string;
  tone: {
    background: string;
    accent: string;
  };
  intensity: 1 | 2 | 3 | 4 | 5;
  longevity: 1 | 2 | 3 | 4 | 5;
  trail: 1 | 2 | 3 | 4 | 5;
  moments: Array<"dia" | "noche" | "ambos">;
  quizMood: "luz" | "floral" | "calidez" | "caracter" | "regalo";
  categoryId?: string | null;
  subcategoryId?: string | null;
  active?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type StoreSettings = {
  whatsappNumber: string;
  announcement: [string, string, string];
  updatedAt?: string;
};

export const defaultStoreSettings: StoreSettings = {
  whatsappNumber: "",
  announcement: ["Fragancias de autor", "Envíos a toda Colombia", "Atención personalizada por WhatsApp"],
};

export const products: Product[] = [
  {
    id: "azul-no-01",
    name: "Azul Nº 01",
    concentration: "Eau de Parfum",
    family: "amaderados",
    olfactiveFamily: "Cítrico · Marino · Amaderado",
    tagline: "La calma después de la lluvia.",
    description:
      "Una ola de aire limpio sobre piel cálida. Bergamota luminosa, sal marina y un fondo de cedro que deja una estela serena, elegante y difícil de olvidar. Es nuestra firma: el azul hecho aroma.",
    notes: {
      top: ["Bergamota de Calabria", "Pimienta rosa", "Sal marina"],
      heart: ["Hojas de violeta", "Romero", "Alga marina"],
      base: ["Cedro de Virginia", "Ámbar blanco", "Almizcle"],
    },
    options: [
      { id: "50ml", label: "50 ml", price: 149000, stock: 9 },
      { id: "100ml", label: "100 ml", price: 219000, stock: 14 },
    ],
    image: "/products/azul-no-01.svg",
    imageAlt: "Frasco azul tinta de Azul Nº 01 con tapa dorada",
    badge: "Nuestra firma",
    tone: { background: "#dfe9f4", accent: "#244d84" },
    intensity: 4,
    longevity: 4,
    trail: 4,
    moments: ["dia", "noche", "ambos"],
    quizMood: "caracter",
  },
  {
    id: "brisa-de-sal",
    name: "Brisa de Sal",
    concentration: "Eau de Toilette",
    family: "frescos",
    olfactiveFamily: "Cítrico acuático",
    tagline: "El verano también se lleva en la piel.",
    description:
      "Como abrir una ventana frente al mar. Limón siciliano, agua de coco y almizcle blanco se encuentran en una fragancia ligera, luminosa y vibrante para los días que empiezan temprano.",
    notes: {
      top: ["Limón siciliano", "Pomelo rosa", "Menta acuática"],
      heart: ["Agua de coco", "Jazmín blanco", "Sal de mar"],
      base: ["Almizcle blanco", "Musgo claro", "Cedro suave"],
    },
    options: [{ id: "100ml", label: "100 ml", price: 179000, stock: 12 }],
    image: "/products/brisa-de-sal.svg",
    imageAlt: "Frasco esbelto color aqua de Brisa de Sal con tapa plateada",
    tone: { background: "#e2f0ef", accent: "#3a8794" },
    intensity: 2,
    longevity: 3,
    trail: 2,
    moments: ["dia", "ambos"],
    quizMood: "luz",
  },
  {
    id: "noche-de-ambar",
    name: "Noche de Ámbar",
    concentration: "Extrait de Parfum",
    family: "orientales",
    olfactiveFamily: "Oriental especiado",
    tagline: "Para las noches que no quieren terminar.",
    description:
      "Un abrazo en cámara lenta. Ámbar fundido, vainilla bourbon y una pizca de pimienta negra construyen un aroma envolvente, cálido y con una estela profunda que permanece en la piel y en la memoria.",
    notes: {
      top: ["Bergamota", "Pimienta negra", "Cardamomo"],
      heart: ["Ámbar", "Flor de azahar", "Canela"],
      base: ["Vainilla bourbon", "Benjuí", "Haba tonka"],
    },
    options: [
      { id: "50ml", label: "50 ml", price: 239000, stock: 6 },
      { id: "100ml", label: "100 ml", price: 329000, stock: 4 },
    ],
    image: "/products/noche-de-ambar.svg",
    imageAlt: "Flacón redondo ámbar de Noche de Ámbar con etiqueta oscura y tapa dorada",
    badge: "Para la noche",
    tone: { background: "#f0e4d6", accent: "#9a572a" },
    intensity: 5,
    longevity: 5,
    trail: 5,
    moments: ["noche"],
    quizMood: "calidez",
  },
  {
    id: "jardin-secreto",
    name: "Jardín Secreto",
    concentration: "Eau de Parfum",
    family: "florales",
    olfactiveFamily: "Floral frutal",
    tagline: "Un jardín a la hora en que cae el rocío.",
    description:
      "Pétalos frescos sobre madera suave. La pera jugosa abre paso a un corazón de peonía y rosa damascena; el musgo blanco le da ese aire íntimo, romántico y luminoso.",
    notes: {
      top: ["Pera Williams", "Grosella negra", "Mandarina"],
      heart: ["Peonía", "Rosa damascena", "Lirio de los valles"],
      base: ["Musgo blanco", "Almizcle", "Madera de cachemira"],
    },
    options: [{ id: "100ml", label: "100 ml", price: 199000, stock: 11 }],
    image: "/products/jardin-secreto.svg",
    imageAlt: "Frasco rosa empolvado de Jardín Secreto rodeado de hojas y tapa dorada",
    badge: "Favorito floral",
    tone: { background: "#f4e5e3", accent: "#a85c74" },
    intensity: 3,
    longevity: 4,
    trail: 3,
    moments: ["dia", "ambos"],
    quizMood: "floral",
  },
  {
    id: "iris-de-medianoche",
    name: "Iris de Medianoche",
    concentration: "Eau de Parfum",
    family: "florales",
    olfactiveFamily: "Floral polvoriento · Amaderado",
    tagline: "Elegancia sin decir una palabra.",
    description:
      "Iris noble, violeta empolvada y sándalo cremoso en un equilibrio sofisticado y envolvente. Una fragancia de piel y silencio, pensada para quienes prefieren ser recordados, no anunciados.",
    notes: {
      top: ["Violeta", "Angélica", "Bayas rosas"],
      heart: ["Iris pallida", "Lirio", "Heliotropo"],
      base: ["Sándalo cremoso", "Almizcle", "Ámbar gris"],
    },
    options: [{ id: "75ml", label: "75 ml", price: 229000, stock: 8 }],
    image: "/products/iris-de-medianoche.svg",
    imageAlt: "Frasco de vidrio ahumado lavanda de Iris de Medianoche con tapa negra",
    badge: "Nueva",
    tone: { background: "#e8e5f0", accent: "#695d86" },
    intensity: 3,
    longevity: 5,
    trail: 4,
    moments: ["noche", "ambos"],
    quizMood: "floral",
  },
  {
    id: "cedro-vetiver",
    name: "Cedro & Vetiver",
    concentration: "Eau de Parfum",
    family: "amaderados",
    olfactiveFamily: "Amaderado verde",
    tagline: "Raíces firmes. Presencia tranquila.",
    description:
      "Pomelo rosado, vetiver de Haití y cedro ahumado en un equilibrio seco, verde y magnético. Una fragancia con carácter que no levanta la voz: simplemente se queda.",
    notes: {
      top: ["Pomelo rosado", "Elemento verde", "Pimienta rosa"],
      heart: ["Vetiver de Haití", "Geranio", "Nuez moscada"],
      base: ["Cedro ahumado", "Pachulí", "Musgo de roble"],
    },
    options: [{ id: "100ml", label: "100 ml", price: 209000, stock: 10 }],
    image: "/products/cedro-vetiver.svg",
    imageAlt: "Frasco verde profundo de Cedro & Vetiver con tapa de madera",
    tone: { background: "#e5ede6", accent: "#376f60" },
    intensity: 4,
    longevity: 4,
    trail: 3,
    moments: ["dia", "noche", "ambos"],
    quizMood: "caracter",
  },
  {
    id: "bruma-de-azahar",
    name: "Bruma de Azahar",
    concentration: "Eau de Toilette",
    family: "frescos",
    olfactiveFamily: "Floral blanco · Cítrico",
    tagline: "Luz suave, piel limpia.",
    description:
      "El aroma de una mañana de primavera. Neroli, mandarina verde y jazmín sambac se posan sobre almizcle suave como una caricia fresca. Delicada, luminosa y fácil de llevar.",
    notes: {
      top: ["Neroli", "Mandarina verde", "Bergamota"],
      heart: ["Azahar", "Jazmín sambac", "Flor de naranjo"],
      base: ["Almizcle suave", "Sándalo blanco", "Haba tonka"],
    },
    options: [{ id: "100ml", label: "100 ml", price: 179000, stock: 10 }],
    image: "/products/bruma-de-azahar.svg",
    imageAlt: "Frasco lechoso de Bruma de Azahar con etiqueta azul y flores blancas",
    tone: { background: "#e9eff4", accent: "#365783" },
    intensity: 2,
    longevity: 3,
    trail: 2,
    moments: ["dia", "ambos"],
    quizMood: "floral",
  },
  {
    id: "descubrimiento-azul",
    name: "Descubrimiento Azul",
    concentration: "Colección de 4 viajes olfativos",
    family: "sets",
    olfactiveFamily: "Set de regalo",
    tagline: "Cuatro formas de enamorarte de Azul.",
    description:
      "Un cofre con cuatro atomizadores de viaje: Azul Nº 01, Jardín Secreto, Noche de Ámbar y Cedro & Vetiver. Perfecto para descubrir tu favorito, viajar ligero o regalar una experiencia completa.",
    notes: {
      top: ["Azul Nº 01", "Jardín Secreto", "Noche de Ámbar", "Cedro & Vetiver"],
      heart: ["4 atomizadores de 10 ml", "Cofre coleccionable", "Listo para regalar"],
      base: ["Cuatro familias olfativas", "Dosis de viaje", "Una firma por descubrir"],
    },
    options: [{ id: "set", label: "Set 4 × 10 ml", price: 139000, stock: 16 }],
    image: "/products/descubrimiento-azul.svg",
    imageAlt: "Cofre azul tinta de Descubrimiento Azul con cuatro atomizadores de viaje",
    badge: "Ideal para regalar",
    tone: { background: "#e3e9f3", accent: "#1d3868" },
    intensity: 3,
    longevity: 3,
    trail: 3,
    moments: ["dia", "noche", "ambos"],
    quizMood: "regalo",
  },
];

export const familyFilters: Array<{ id: "todos" | FamilyId; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "frescos", label: "Frescos" },
  { id: "florales", label: "Florales" },
  { id: "amaderados", label: "Amaderados" },
  { id: "orientales", label: "Orientales" },
  { id: "sets", label: "Para regalar" },
];

export const productsById = Object.fromEntries(products.map((product) => [product.id, product])) as Record<
  string,
  Product
>;

export function getDefaultOption(product: Product): ProductOption {
  return product.options[product.options.length - 1];
}

export function getLowestPrice(product: Product): number {
  return Math.min(...product.options.map((option) => option.price));
}

export function findOption(product: Product, optionId: string): ProductOption | undefined {
  return product.options.find((option) => option.id === optionId);
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\u00a0/g, " ");
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function noteKeywords(product: Product): string {
  return normalizeText(
    [
      product.name,
      product.concentration,
      product.olfactiveFamily,
      product.tagline,
      product.description,
      ...product.notes.top,
      ...product.notes.heart,
      ...product.notes.base,
    ].join(" "),
  );
}
