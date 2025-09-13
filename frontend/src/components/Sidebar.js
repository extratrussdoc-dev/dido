import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  ShoppingBag, 
  Receipt, 
  Users, 
  Package, 
  BarChart3, 
  LogOut,
  Database,
  Wallet
} from 'lucide-react';
import { Button } from './ui/button';
import CompanySwitcher from './CompanySwitcher';

const Sidebar = ({ onLogout, API, currentCompany, onCompanyChange }) => {
  const location = useLocation();

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      color: 'text-blue-600'
    },
    {
      name: 'Penjualan',
      path: '/sales',
      icon: ShoppingCart,
      color: 'text-green-600'
    },
    {
      name: 'Pembelian',
      path: '/purchases',
      icon: ShoppingBag,
      color: 'text-purple-600'
    },
    {
      name: 'Biaya',
      path: '/expenses',
      icon: Receipt,
      color: 'text-red-600'
    },
    {
      name: 'Kontak',
      path: '/contacts',
      icon: Users,
      color: 'text-indigo-600'
    },
    {
      name: 'Inventori',
      path: '/inventory',
      icon: Package,
      color: 'text-orange-600'
    },
    {
      name: 'Laporan',
      path: '/reports',
      icon: BarChart3,
      color: 'text-teal-600'
    }
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-xl border-r border-gray-200 flex flex-col z-30">
      {/* Logo Section */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <Database className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Kledo Viewer</h1>
            <p className="text-xs text-gray-500">API Data Explorer</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                active
                  ? 'bg-blue-50 text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon 
                className={`w-5 h-5 ${active ? item.color : 'text-gray-400 group-hover:text-gray-600'}`} 
              />
              <span className={`font-medium ${active ? 'text-blue-700' : ''}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Company Switcher Section */}
      <div className="border-t border-gray-200 p-4">
        <div className="mb-4">
          <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
            Perusahaan Aktif
          </p>
          <CompanySwitcher 
            API={API}
            currentCompany={currentCompany}
            onCompanyChange={onCompanyChange}
          />
        </div>
        
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Wallet className="w-4 h-4" />
            <span>Status: Connected</span>
          </div>
        </div>
        
        <Button
          onClick={onLogout}
          variant="outline"
          className="w-full flex items-center space-x-2 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </Button>
      </div>
    </div>
  );
};

export default Sidebar;