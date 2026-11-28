import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Ucapan / RSVP tamu. `clientRef` dipakai untuk idempotensi sync cloud. */
export const wishes = pgTable("wishes", {
  id: serial("id").primaryKey(),
  clientRef: text("client_ref"),
  name: text("name").notNull(),
  attendance: text("attendance").notNull().default("hadir"),
  guests: integer("guests").notNull().default(1),
  message: text("message").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Daftar tamu undangan + override visibilitas acara. */
export const guests = pgTable("guests", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  showAkad: integer("show_akad").notNull().default(1),
  showResepsi: integer("show_resepsi").notNull().default(1),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Konfigurasi admin — satu baris (id = 1). Meniru `AdminConfig` di repo GitHub
 * (aldyisyan/Undangan-ica-dan-iwan) sehingga field-nya kompatibel satu per satu.
 */
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WishRow = typeof wishes.$inferSelect;
export type GuestRow = typeof guests.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
