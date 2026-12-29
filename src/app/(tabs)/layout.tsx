import { TabBar } from "@/components/tab-bar";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto max-w-md px-5 pb-28" style={{ paddingTop: "calc(env(safe-area-inset-top) + 1.25rem)" }}>
        {children}
      </main>
      <TabBar />
    </>
  );
}
