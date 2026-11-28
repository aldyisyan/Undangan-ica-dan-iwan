import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const wishes = pgTable("wishes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  attendance: text("attendance").notNull().default("hadir"),
  guests: integer("guests").notNull().default(1),
  message: text("message").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WishRow = typeof wishes.$inferSelect;
