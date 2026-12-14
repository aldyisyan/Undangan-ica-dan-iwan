import { boolean, customType, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const numericNumber = customType<{ data: number; driverData: string }>({
  dataType() {
    return "numeric";
  },
  fromDriver(value) {
    return Number(value);
  },
  toDriver(value) {
    return String(value);
  },
});

/**
 * Penyimpanan key-value JSON (pengaturan, ucapan RSVP, daftar tamu, hash PIN).
 * Dipakai bila DATABASE_URL tersedia dan Supabase tidak dikonfigurasi.
 */
export const kvStore = pgTable("kv_store", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** File unggahan admin (gambar, musik, voice note) saat memakai driver Postgres. */
export const mediaFiles = pgTable("media_files", {
  key: text("key").primaryKey(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Layer dekorasi parallax multi-seksi untuk beranda & editor studio admin. */
export const parallaxAssets = pgTable("parallax_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  sectionKey: text("section_key").notNull(),
  assetName: text("asset_name").notNull(),
  imageUrl: text("image_url").notNull(),
  posX: numericNumber("pos_x").notNull().default(50),
  posY: numericNumber("pos_y").notNull().default(50),
  scale: numericNumber("scale").notNull().default(1),
  rotate: numericNumber("rotate").notNull().default(0),
  zIndex: integer("z_index").notNull().default(10),
  parallaxSpeed: numericNumber("parallax_speed").notNull().default(0.2),
  ambientFloat: boolean("ambient_float").notNull().default(true),
  isVisible: boolean("is_visible").notNull().default(true),
});
