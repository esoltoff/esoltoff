import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Placeholder data — replace with real entries from the eggersmannusa.com brochure.
// Prices are in cents. Samples are typically free or low-cost; care products carry full retail.
const products = [
  // ---------- SAMPLES ----------
  {
    slug: "veneer-walnut-natural",
    sku: "SMP-VEN-WAL-01",
    name: "Walnut Natural Veneer",
    category: "sample",
    collection: "Veneer",
    description:
      "Natural American walnut veneer with a soft satin finish. Sample size approximately 4\" x 4\".",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "Walnut", finish: "Satin", size: '4" x 4"' },
  },
  {
    slug: "veneer-oak-smoked",
    sku: "SMP-VEN-OAK-02",
    name: "Smoked Oak Veneer",
    category: "sample",
    collection: "Veneer",
    description:
      "European oak with a smoked, brushed finish that emphasizes the grain.",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "Smoked Oak", finish: "Brushed", size: '4" x 4"' },
  },
  {
    slug: "lacquer-matte-white",
    sku: "SMP-LAC-WHT-01",
    name: "Matte White Lacquer",
    category: "sample",
    collection: "Lacquer",
    description:
      "Signature matte lacquer in pure white. Anti-fingerprint surface.",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "White", finish: "Matte", size: '4" x 4"' },
  },
  {
    slug: "lacquer-gloss-graphite",
    sku: "SMP-LAC-GRA-02",
    name: "High Gloss Graphite Lacquer",
    category: "sample",
    collection: "Lacquer",
    description: "High-gloss lacquer in deep graphite with a mirror-like finish.",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "Graphite", finish: "High Gloss", size: '4" x 4"' },
  },
  {
    slug: "stone-calacatta",
    sku: "SMP-STN-CAL-01",
    name: "Calacatta Quartz",
    category: "sample",
    collection: "Stone",
    description: "Engineered quartz with calacatta veining. Honed finish.",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "White / Gold", finish: "Honed", size: '4" x 4"' },
  },
  {
    slug: "metal-brushed-bronze",
    sku: "SMP-MTL-BRZ-01",
    name: "Brushed Bronze Metal",
    category: "sample",
    collection: "Metal",
    description: "Real bronze surface with a directional brushed finish.",
    priceCents: 0,
    imageUrl: null,
    attributes: { color: "Bronze", finish: "Brushed", size: '4" x 4"' },
  },

  // ---------- CARE PRODUCTS ----------
  {
    slug: "care-lacquer-cleaner-500ml",
    sku: "CARE-LAC-CLN-500",
    name: "Lacquer Surface Cleaner — 500ml",
    category: "care",
    collection: "Cleaner",
    description:
      "pH-neutral cleaner formulated for matte and gloss lacquer cabinetry. Streak-free.",
    priceCents: 2400,
    imageUrl: null,
    attributes: { volume: "500 ml", surface: "Lacquer" },
  },
  {
    slug: "care-wood-polish-250ml",
    sku: "CARE-WD-POL-250",
    name: "Veneer Conditioning Polish — 250ml",
    category: "care",
    collection: "Polish",
    description:
      "Nourishing polish for natural and stained wood veneers. Restores depth without buildup.",
    priceCents: 3200,
    imageUrl: null,
    attributes: { volume: "250 ml", surface: "Wood Veneer" },
  },
  {
    slug: "care-stone-sealer-500ml",
    sku: "CARE-STN-SEAL-500",
    name: "Stone & Quartz Sealer — 500ml",
    category: "care",
    collection: "Sealer",
    description: "Penetrating sealer for natural stone, quartz, and engineered surfaces.",
    priceCents: 3800,
    imageUrl: null,
    attributes: { volume: "500 ml", surface: "Stone / Quartz" },
  },
  {
    slug: "care-microfiber-cloth-set",
    sku: "CARE-CLOTH-SET",
    name: "Premium Microfiber Cloth Set (3-pack)",
    category: "care",
    collection: "Accessory",
    description:
      "Lint-free microfiber cloths designed for use with our cleaners. Machine washable.",
    priceCents: 1800,
    imageUrl: null,
    attributes: { count: 3, material: "Microfiber" },
  },
  {
    slug: "care-kit-essentials",
    sku: "CARE-KIT-ESS",
    name: "Essentials Care Kit",
    category: "care",
    collection: "Kit",
    description:
      "Lacquer cleaner, veneer polish, and a 3-pack of microfiber cloths in a presentation box.",
    priceCents: 7200,
    imageUrl: null,
    attributes: { contents: "Cleaner + Polish + Cloths" },
  },
];

async function main() {
  console.log(`Seeding ${products.length} products...`);
  for (const p of products) {
    const { attributes, ...rest } = p;
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: { ...rest, attributes: JSON.stringify(attributes) },
      create: { ...rest, attributes: JSON.stringify(attributes) },
    });
  }
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
