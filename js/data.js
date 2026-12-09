/**
 * novark — Structured agency data (real live captures + marked placeholders).
 * See DIRECTION.md §7 for the full confirmation checklist.
 */

export const NOVARK_CONFIG = {
  brand: "novark",
  tagline: "We build what brings customers.",
  whatsappDigits: "919233485873",
  whatsappDisplay: "+91 92334 85873",
  email: "hello@novark.studio", // Placeholder — awaiting Jeremy's final address
  instagram: "@novark.studio",   // Placeholder — awaiting Jeremy's final handle
  location: "Shillong & Beyond",
  proofStat: {
    count: 20,
    suffix: "+",
    windowLabel: "clients in the last 6 months",
    regionLabel: "happy clients across Shillong & beyond",
  },
};

export const SERVICES = [
  {
    id: "websites",
    num: "01",
    title: "Websites",
    kicker: "CUSTOM DESIGN · MOTION · SPEED",
    summary:
      "Editorial, fast-loading websites engineered around real photography and clear conversion paths — built to turn local searches into booked enquiries.",
    deliverables: ["Custom architecture", "Scroll storytelling", "Mobile-first speed", "Local SEO basics"],
    ctaLabel: "Start a website",
    basePath: "assets/img/services/srv-websites",
    alt: "Daylight studio desk with a brushed aluminum laptop, cotton wireframe sketchbook, and ceramic cup",
  },
  {
    id: "chatbots",
    num: "02",
    title: "AI Chatbots",
    kicker: "WHATSAPP & WEB AUTOMATION",
    summary:
      "Calm, accurate assistants trained on your actual catalogue, pricing, and slots — answering customer questions and qualifying bookings round the clock.",
    deliverables: ["WhatsApp integration", "Slot & quote triage", "Catalogue memory", "Human handoff"],
    ctaLabel: "Build an assistant",
    basePath: "assets/img/services/srv-chatbots",
    alt: "Natural oak retail counter with a matte smartphone displaying a calm chat thread, brass bell, and glass carafe",
  },
  {
    id: "stores",
    num: "03",
    title: "Online Stores",
    kicker: "CATALOGUE · UPI · ORDER FLOW",
    summary:
      "Tactile online storefronts built for phones first — crisp product galleries, effortless bag flows, and friction-free UPI or WhatsApp checkout.",
    deliverables: ["Custom storefront UI", "UPI & card checkout", "WhatsApp order relay", "Inventory control"],
    ctaLabel: "Launch a store",
    basePath: "assets/img/services/srv-stores",
    alt: "Travertine packing table with an unbleached linen parcel box, handheld payment terminal, and cotton ribbon",
  },
];

export const PROCESS_STEPS = [
  {
    num: "01",
    title: "Discover",
    copy: "We audit how customers currently find you, map what slows them down, and lock a single clear conversion goal.",
  },
  {
    num: "02",
    title: "Direction",
    copy: "Palette, typography, photography, and motion rhythm are art-directed upfront so nothing looks like a recycled template.",
  },
  {
    num: "03",
    title: "Build & Motion",
    copy: "Hand-coded static speed, tactile 2D/3D choreography, and real phone testing before a single line ships.",
  },
  {
    num: "04",
    title: "Launch",
    copy: "Connected to your domain, WhatsApp, and analytics — with clean documentation so your team stays in control.",
  },
];

export const CLIENT_ROSTER = [
  { num: "01", name: "Robert Junior Pâtisserie", scope: "Website & Ordering", city: "Shillong", year: "2026" },
  { num: "02", name: "Savor by Dee", scope: "Online Store & Brand", city: "Shillong", year: "2026" },
  { num: "03", name: "Meghalaya MUN", scope: "Event Platform", city: "Meghalaya", year: "2026" },
  { num: "04", name: "Aiden Store", scope: "Online Store", city: "Shillong", year: "2026" },
  { num: "05", name: "The Roots Shillong", scope: "Website & Brand Story", city: "Shillong", year: "2026" },
  { num: "06", name: "Rosie's Boutique", scope: "Storefront Showcase", city: "Shillong", year: "2026" },
  { num: "07", name: "B for Baking", scope: "3D Scroll Story", city: "Shillong", year: "2026" },
  { num: "08", name: "Bloom Box", scope: "3D Scroll & WhatsApp Tray", city: "Shillong", year: "2026" },
  { num: "09", name: "Imprint Studio", scope: "Portfolio Experience", city: "Shillong", year: "2026" },
  { num: "10", name: "Lifetouch Photography", scope: "Editorial Showcase", city: "Shillong", year: "2026" },
];

export const PROJECTS = [
  {
    id: "robert-junior",
    num: "01",
    client: "Robert Junior Pâtisserie",
    category: "websites",
    categoryLabel: "Website",
    year: "2026",
    outcome: "Editorial pastry flagship with interactive menu discovery and direct WhatsApp ordering.",
    liveUrl: "https://robertjunior.in",
    desktopImg: "assets/img/work/robertjunior-desktop.webp",
    desktopImgS: "assets/img/work/robertjunior-desktop-s.webp",
    mobileImg: "assets/img/work/robertjunior-mobile.webp",
    tags: ["Custom Web", "Scroll Motion", "WhatsApp Flow"],
    featured: true,
  },
  {
    id: "savor-by-dee",
    num: "02",
    client: "Savor by Dee",
    category: "stores",
    categoryLabel: "Online Store",
    year: "2026",
    outcome: "Direct-to-customer bakery storefront streamlining custom cake enquiries and daily menu orders.",
    liveUrl: "https://savorbydee.in",
    desktopImg: "assets/img/work/savorbydee-desktop.webp",
    desktopImgS: "assets/img/work/savorbydee-desktop-s.webp",
    mobileImg: "assets/img/work/savorbydee-mobile.webp",
    tags: ["Online Store", "Mobile UX", "Admin Workflow"],
    featured: true,
  },
  {
    id: "meghalaya-mun",
    num: "03",
    client: "Meghalaya MUN",
    category: "websites",
    categoryLabel: "Website",
    year: "2026",
    outcome: "High-clarity conference platform guiding delegate registrations, committee briefs, and schedules.",
    liveUrl: "https://meghalayamun.in",
    desktopImg: "assets/img/work/meghalayamun-desktop.webp",
    desktopImgS: "assets/img/work/meghalayamun-desktop-s.webp",
    mobileImg: "assets/img/work/meghalayamun-mobile.webp",
    tags: ["Event Site", "Registration UX", "Motion"],
    featured: true,
  },
  {
    id: "aiden-store",
    num: "04",
    client: "Aiden Store",
    category: "stores",
    categoryLabel: "Online Store",
    year: "2026",
    outcome: "Clean local retail catalogue built for fast phone browsing and friction-free bag checkout.",
    liveUrl: "https://aidenstore.in",
    desktopImg: "assets/img/work/aidenstore-desktop.webp",
    desktopImgS: "assets/img/work/aidenstore-desktop-s.webp",
    mobileImg: "assets/img/work/aidenstore-mobile.webp",
    tags: ["E-Commerce", "Catalogue", "Performance"],
    featured: false,
  },
  {
    id: "concierge-chatbot",
    num: "05",
    client: "Local Concierge AI",
    category: "chatbots",
    categoryLabel: "AI Chatbot",
    year: "2026",
    outcome: "24/7 bilingual booking assistant that qualifies custom orders and hands clean summaries to WhatsApp.",
    liveUrl: null,
    desktopImg: "assets/img/work/chatbot-desktop.webp",
    desktopImgS: "assets/img/work/chatbot-desktop-s.webp",
    mobileImg: "assets/img/work/chatbot-mobile.webp",
    tags: ["AI Chatbot", "WhatsApp API", "Order Triage"],
    featured: false,
  },
  {
    id: "local-commerce-engine",
    num: "06",
    client: "Shillong Goods Store",
    category: "stores",
    categoryLabel: "Online Store",
    year: "2026",
    outcome: "Lightweight static commerce architecture pairing instant UPI checkout with same-day dispatch tracking.",
    liveUrl: null,
    desktopImg: "assets/img/work/store-desktop.webp",
    desktopImgS: "assets/img/work/store-desktop-s.webp",
    mobileImg: "assets/img/work/store-mobile.webp",
    tags: ["Storefront", "UPI Checkout", "Zero-Bloat"],
    featured: false,
  },
];
