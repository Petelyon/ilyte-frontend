import { ReactNode } from "react";
import { useLocation } from "wouter";
import { LogOut } from "lucide-react";
import { Navigation } from "./Navigation";
import { useAuth } from "@/context/AuthContext";
import logo from "@assets/IMG_1210_1784201203626.png";

export function Shell({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const [, navigate] = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-gray-50/50">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-64 flex-col bg-white border-r border-gray-100 shadow-sm z-10">
        <div className="p-6 flex items-center gap-3">
          <img src={logo} alt="iLyte" className="w-10 h-10 rounded-xl object-cover" />
          <span className="font-bold text-xl tracking-tight text-gray-900">iLyte</span>
        </div>

        <Navigation className="flex-1 px-4 flex flex-col gap-2" itemClassName="px-4 py-3 rounded-xl transition-colors font-medium flex items-center gap-3" />

        {/* Logout at bottom of sidebar */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors font-medium text-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b border-gray-100 flex items-center justify-between px-4 py-4 z-10">
          <div className="flex items-center gap-2">
            <img src={logo} alt="iLyte" className="w-8 h-8 rounded-lg object-cover" />
            <span className="font-bold text-lg tracking-tight text-gray-900">iLyte</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-gray-400 hover:text-red-500 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto px-4 pt-6 pb-28 md:p-8 md:pb-10 lg:p-10">
          <div className="max-w-5xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 pb-safe z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.02)]">
        <Navigation className="flex justify-around items-center px-2 py-2" itemClassName="flex flex-col items-center justify-center p-2 rounded-xl text-xs gap-1 font-medium transition-colors" showLabelsOnMobile={true} />
      </div>
    </div>
  );
}
