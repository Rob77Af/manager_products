import { Sidebar } from "@/components/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-100">
      <Sidebar />
      <main className="flex-1 w-full p-4 sm:p-6 md:p-8 overflow-y-auto max-w-6xl">
        {children}
      </main>
    </div>
  );
}
