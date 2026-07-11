import { Outlet } from 'react-router-dom';
import TopBar from './TopBar';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function Layout() {
  useWebSocket();
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
