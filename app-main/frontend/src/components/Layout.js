import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  FileText,
  DollarSign,
  Wallet,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  Leaf
} from 'lucide-react';
import { Button } from './ui/button';

export default function Layout({ children, user, onLogout }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Stock', href: '/stock', icon: Package },
    { name: 'Customers', href: '/customers', icon: Users },
    { name: 'Suppliers', href: '/suppliers', icon: Truck },
    { name: 'Billing', href: '/billing', icon: FileText },
    { name: 'Transactions', href: '/transactions', icon: DollarSign },
    { name: 'Salaries', href: '/salaries', icon: Wallet },
    { name: 'Reports', href: '/reports', icon: BarChart3 },
    { name: 'Notifications', href: '/notifications', icon: Bell }
  ];

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Mobile Header */}
      <div className="md:hidden h-16 border-b border-stone-200 bg-white/80 backdrop-blur-md sticky top-0 z-50 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Leaf className="w-6 h-6 text-emerald-600" strokeWidth={2} />
          <span className="font-bold text-lg text-stone-900">Veggie Handler</span>
        </div>
        <button
          data-testid="mobile-menu-button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 text-stone-600 hover:text-stone-900"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        data-testid="sidebar"
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-stone-900 text-stone-50 transform transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-stone-800">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 p-2 rounded-lg">
                <Leaf className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <div>
                <h2 className="font-bold text-lg">Veggie Handler</h2>
                <p className="text-xs text-stone-400">{user.role}</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  data-testid={`nav-${item.name.toLowerCase()}`}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                  <span className="font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-stone-800">
            <div className="mb-3 px-4">
              <p className="text-xs text-stone-500 mb-1">Signed in as</p>
              <p className="font-medium text-white">{user.name}</p>
            </div>
            <Button
              data-testid="logout-button"
              onClick={onLogout}
              className="w-full bg-stone-800 hover:bg-stone-700 text-white rounded-lg py-2 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          data-testid="sidebar-overlay"
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="md:ml-64 min-h-screen">
        {children}
      </main>
    </div>
  );
}