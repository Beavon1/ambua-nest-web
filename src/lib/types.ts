export type View =
  | "overview"
  | "properties"
  | "tenants"
  | "payments"
  | "requests"
  | "settings";

export type ModalKind =
  | "plot"
  | "unit"
  | "tenant"
  | "payment"
  | "request"
  | "backup"
  | "tenantDetail";

export type Plot = {
  id: number;
  name: string;
  location: string;
  unitCount?: number;
};

export type Unit = {
  id: number;
  plotId: number;
  plotName: string;
  unitNumber: string;
  rent: number;
  occupant: string | null;
  occupantId?: number | null;
};

export type Tenant = {
  id: number;
  name: string;
  phone: string;
  idNumber: string;
  rent: number;
  moveInDate: string;
  status: "active" | "vacated" | string;
  unitId: number | null;
  plotName: string;
  unitNumber: string;
  balance: number;
  totalPaid: number;
};

export type Payment = {
  id: number;
  tenantId: number | null;
  tenantName: string;
  amount: number;
  method: "mpesa" | "bank" | "cash" | string;
  reference: string | null;
  paidOn: string;
  note: string | null;
};

export type RequestNotice = {
  id: number;
  type: "request" | "notice";
  title: string;
  target: string;
  status: "open" | "resolved" | "sent";
  date: string;
  details: string;
};

export type AgencySettings = {
  agencyName: string;
  agencyCode: string;
  tagline: string;
  tillNumber: string;
  tillName: string;
  paybill: string;
  billingPhone: string;
  poweredBy: string;
};

export type Kpis = {
  plots: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  activeTenants: number;
  expectedMonthly: number;
  collectedThisMonth: number;
  collectedTotal: number;
  arrears: number;
  tenantsInArrears: number;
  occupancy: number;
};

export type WorkspaceData = {
  settings: AgencySettings;
  plots: Plot[];
  units: Unit[];
  tenants: Tenant[];
  payments: Payment[];
  requests: RequestNotice[];
  kpis: Kpis;
  generatedAt: string;
};

export type BackupPayload = {
  app: string;
  version: number;
  exportedAt: string;
  settings: AgencySettings;
  plots: Plot[];
  units: Unit[];
  tenants: Tenant[];
  payments: Payment[];
  requests: RequestNotice[];
};

export type ActionResult = {
  ok: true;
  data: WorkspaceData;
  message?: string;
};

export type TenantAccount = {
  tenant: Tenant;
  payments: Payment[];
  notices: RequestNotice[];
  settings: AgencySettings;
};

export const DEFAULT_SETTINGS: AgencySettings = {
  agencyName: "Ambua Nest Realty",
  agencyCode: "ANR-ELD",
  tagline: "Property & Rental Workspace",
  tillNumber: "",
  tillName: "Beavon Atambo",
  paybill: "",
  billingPhone: "",
  poweredBy: "Powered by Ambua Nest Realty",
};
