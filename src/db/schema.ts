import {
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Single-row workspace settings (id is always 1).
 */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  agencyName: text("agency_name").notNull().default("Ambua Nest Realty"),
  agencyCode: text("agency_code").notNull().default("ANR-ELD"),
  tagline: text("tagline").notNull().default("Property & Rental Workspace"),
  tillNumber: text("till_number").notNull().default(""),
  tillName: text("till_name").notNull().default("Beavon Atambo"),
  paybill: text("paybill").notNull().default(""),
  billingPhone: text("billing_phone").notNull().default(""),
  poweredBy: text("powered_by").notNull().default("Powered by Ambua Nest Realty"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const plots = pgTable("plots", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  location: text("location").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const units = pgTable("units", {
  id: serial("id").primaryKey(),
  plotId: integer("plot_id")
    .notNull()
    .references(() => plots.id, { onDelete: "cascade" }),
  unitNumber: text("unit_number").notNull(),
  rent: integer("rent").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tenants = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  idNumber: text("id_number").notNull().default(""),
  unitId: integer("unit_id").references(() => units.id, { onDelete: "set null" }),
  rent: integer("rent").notNull().default(0),
  moveInDate: date("move_in_date", { mode: "string" }).notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").references(() => tenants.id, {
    onDelete: "set null",
  }),
  tenantName: text("tenant_name").notNull().default(""),
  amount: integer("amount").notNull().default(0),
  method: text("method").notNull().default("mpesa"),
  reference: text("reference"),
  paidOn: date("paid_on", { mode: "string" }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const requests = pgTable("requests", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("request"),
  title: text("title").notNull(),
  target: text("target").notNull().default("All units"),
  status: text("status").notNull().default("open"),
  date: date("date", { mode: "string" }).notNull(),
  details: text("details").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SettingsRow = typeof settings.$inferSelect;
export type PlotRow = typeof plots.$inferSelect;
export type UnitRow = typeof units.$inferSelect;
export type TenantRow = typeof tenants.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type RequestRow = typeof requests.$inferSelect;
