import { customType, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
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
