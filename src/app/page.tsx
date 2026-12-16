import WorkspaceDashboard from "@/components/WorkspaceDashboard";
import Link from "next/link";
import type { View, WorkspaceData } from "@/lib/types";
import { getWorkspaceData } from "@/lib/workspace";

export const dynamic = "force-dynamic";

const VIEWS: View[] = [
  "overview",
  "properties",
  "tenants",
  "payments",
  "requests",
  "settings",
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const params = await searchParams;
  const initialView = VIEWS.find((v) => v === params?.view) ?? "overview";

  let data: WorkspaceData | null = null;
  try {
    data = await getWorkspaceData();
  } catch (error) {
    console.error("Could not load the workspace", error);
  }

  if (!data) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-red-50 text-lg">
            ⚠️
          </div>
          <h1 className="mt-4 text-lg font-semibold text-slate-900">
            Workspace unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            The rental workspace could not reach its database. Confirm the PostgreSQL
            service is running and reload this page.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-lg bg-[#062c1e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a3d2a]"
          >
            Try again
          </Link>
        </div>
      </main>
    );
  }

  return <WorkspaceDashboard initial={data} initialView={initialView} isPlatform />;
}
