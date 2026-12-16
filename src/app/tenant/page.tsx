import TenantPortal from "@/components/TenantPortal";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { getWorkspaceData } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tenant portal · Ambua Nest Realty",
  description:
    "Check your rent balance, payment history, notices and report maintenance issues.",
};

export default async function TenantPage() {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = (await getWorkspaceData()).settings;
  } catch (error) {
    console.error("Tenant page could not load settings", error);
  }
  return <TenantPortal initialSettings={settings} />;
}
