import { Product, ProductCategory } from '../types';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Jewelry',
  'Bags',
  'Gift Boxes',
  'Fashion Accessories',
];

export const FREE_SHIPPING_THRESHOLD_PKR = 5000;
export const FLAT_SHIPPING_RATE_PKR = 250;

export const HERO_IMAGE_URL = '/src/assets/images/hero_gold_ivory_jewelry_1798135003987.jpg';

const SAMPLE_TIMESTAMP = '2026-04-01T10:00:00.000Z';

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'sc-sample-bridal-set',
    sku: 'SC-JEW-101',
    name: 'Pearl Choker & Drop Earrings Set',
    category: 'Jewelry',
    pricePkr: 4500,
    stockQuantity: 10,
    description:
      'Delicate gold-tone necklace draped with luminous faux pearls paired with matching drop earrings. Ideal for festive and wedding evenings.',
    imageDataUrl: '/src/assets/images/product_jewelry_bridal_set_1798135003127.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-bangles',
    sku: 'SC-JEW-102',
    name: 'Sculpted Gold Bangle Stack',
    category: 'Jewelry',
    pricePkr: 2800,
    stockQuantity: 14,
    description:
      'Set of five textured gold-tone bangles combining hammered, twisted, beaded, and polished bands for effortless stacking.',
    imageDataUrl: '/src/assets/images/product_jewelry_bangles_1798135002116.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-necklace',
    sku: 'SC-JEW-103',
    name: 'Layered Crescent Gold Necklace',
    category: 'Jewelry',
    pricePkr: 3200,
    stockQuantity: 12,
    description:
      'Triple-tier herringbone chain necklace accented with a minimalist sculpted crescent pendant and adjustable clasp.',
    imageDataUrl: '/src/assets/images/product_jewelry_necklace_1798134493535.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-earrings',
    sku: 'SC-JEW-104',
    name: 'Baroque Pearl Gold Hoop Earrings',
    category: 'Jewelry',
    pricePkr: 1850,
    stockQuantity: 18,
    description:
      'Brushed gold-tone chunky huggie hoops finished with organic baroque pearl drops for timeless everyday polish.',
    imageDataUrl: '/src/assets/images/product_jewelry_earrings_1798134493343.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-bracelet',
    sku: 'SC-JEW-105',
    name: 'Delicate Pearl Chain Bracelet',
    category: 'Jewelry',
    pricePkr: 1650,
    stockQuantity: 16,
    description:
      'Fine gold-tone link bracelet spaced with dainty pearl stations and an extender chain for a tailored fit.',
    imageDataUrl: '/src/assets/images/product_jewelry_bracelet_1798135002948.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-rings',
    sku: 'SC-JEW-106',
    name: 'Gold Signet & Pearl Ring Duo',
    category: 'Jewelry',
    pricePkr: 2200,
    stockQuantity: 15,
    description:
      'Coordinated two-piece ring set featuring a smooth oval signet band and a solitaire pearl ring in warm gold finish.',
    imageDataUrl: '/src/assets/images/product_jewelry_ring_set_1798135004002.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-bag',
    sku: 'SC-BAG-107',
    name: 'Quilted Evening Shoulder Bag',
    category: 'Bags',
    pricePkr: 5400,
    stockQuantity: 8,
    description:
      'Structured quilted flap bag with antique gold-tone turn-lock clasp and woven chain shoulder strap.',
    imageDataUrl: '/src/assets/images/product_bag_clutch_1798134491384.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-gift-box',
    sku: 'SC-GIF-108',
    name: 'Signature Ribbon Keepsake Gift Box',
    category: 'Gift Boxes',
    pricePkr: 1500,
    stockQuantity: 25,
    description:
      'Two-tone ivory and charcoal keepsake gift box tied with a satin champagne ribbon and soft drawstring pouch.',
    imageDataUrl: '/src/assets/images/product_gift_box_1798134492132.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
  {
    id: 'sc-sample-scarf',
    sku: 'SC-ACC-109',
    name: 'Striped Silk Scarf & Cuff Set',
    category: 'Fashion Accessories',
    pricePkr: 2400,
    stockQuantity: 11,
    description:
      'Ivory silk-feel square scarf framed with gold and charcoal border stripes, paired with a brushed gold open cuff.',
    imageDataUrl: '/src/assets/images/product_accessory_scarf_1798134493048.jpg',
    isSample: true,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
  },
];
