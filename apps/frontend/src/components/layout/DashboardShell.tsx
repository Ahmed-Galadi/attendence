import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const DashboardShell = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex h-screen bg-gray-100">
    <Sidebar />
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header title={title} />
      <main className="flex-1 overflow-y-auto scrollbar-thin p-6 lg:p-8">
        <div className="mx-auto max-w-7xl animate-fade-in">{children}</div>
      </main>
    </div>
  </div>
);
