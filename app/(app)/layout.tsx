import type { Metadata } from "next";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { WorkspaceDialogs } from "@/components/app/workspace-dialogs";
import { WorkspaceProvider } from "@/lib/data/workspace";

export const metadata: Metadata = { title: "Çalışma alanı · İk-Mete", robots: { index: false } };

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <WorkspaceProvider>
      <div className="flex h-dvh overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-y-auto p-5 lg:p-8">{children}</main>
        </div>
      </div>
      <WorkspaceDialogs />
    </WorkspaceProvider>
  );
}
