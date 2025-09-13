import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  ShoppingBag, 
  Receipt, 
  Users, 
  Package,
  TrendingUp,
  Activity,
  RefreshCw
} from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner';
import axios from 'axios';

const Dashboard = ({ API, currentCompany, refreshTrigger }) => {
  const [stats, setStats] = useState({
    total_invoices: 0,
    total_purchases: 0,
    total_expenses: 0,
    total_contacts: 0,
    total_products: 0
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardStats = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
      
      if (showToast) {
        toast.success('Data berhasil diperbarui');
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast.error('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchDashboardStats(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchDashboardStats(true);
    }
  }, [currentCompany]);

  const handleRefresh = () => {
    fetchDashboardStats(true);
  };

  const statsCards = [
    {
      title: 'Total Penjualan',
      value: stats.total_invoices,
      icon: ShoppingCart,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      description: 'Invoice penjualan'
    },
    {
      title: 'Total Pembelian',
      value: stats.total_purchases,
      icon: ShoppingBag,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      description: 'Invoice pembelian'
    },
    {
      title: 'Total Biaya',
      value: stats.total_expenses,
      icon: Receipt,
      color: 'bg-red-500',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
      description: 'Pengeluaran bisnis'
    },
    {
      title: 'Total Kontak',
      value: stats.total_contacts,
      icon: Users,
      color: 'bg-indigo-500',
      bgColor: 'bg-indigo-50',
      textColor: 'text-indigo-700',
      description: 'Customer & vendor'
    },
    {
      title: 'Total Produk',
      value: stats.total_products,
      icon: Package,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-700',
      description: 'Item inventori'
    }
  ];

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Ringkasan data Kledo Anda</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="loading-skeleton h-32"></Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">
            Ringkasan data Kledo Anda
            {currentCompany && (
              <span className="text-blue-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <Button 
          onClick={handleRefresh}
          disabled={refreshing}
          className="bg-blue-600 hover:bg-blue-700 text-white btn-hover"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Memperbarui...' : 'Perbarui Data'}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="stats-card glass-card border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mb-1">
                      {stat.value.toLocaleString('id-ID')}
                    </p>
                    <p className={`text-xs ${stat.textColor}`}>{stat.description}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                    <Icon className={`w-6 h-6 ${stat.textColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>Aktivitas Terkini</span>
            </CardTitle>
            <CardDescription>Status dan aktivitas sistem</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-green-700">Koneksi API Aktif</span>
                </div>
                <span className="text-xs text-green-600">Online</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-sm font-medium text-blue-700">Data Tersinkronisasi</span>
                </div>
                <span className="text-xs text-blue-600">Terbaru</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <span>Navigasi Cepat</span>
            </CardTitle>
            <CardDescription>Akses menu utama dengan cepat</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="h-12 flex-col space-y-1 border-green-200 hover:bg-green-50">
                <ShoppingCart className="w-4 h-4 text-green-600" />
                <span className="text-xs">Penjualan</span>
              </Button>
              <Button variant="outline" className="h-12 flex-col space-y-1 border-purple-200 hover:bg-purple-50">
                <ShoppingBag className="w-4 h-4 text-purple-600" />
                <span className="text-xs">Pembelian</span>
              </Button>
              <Button variant="outline" className="h-12 flex-col space-y-1 border-indigo-200 hover:bg-indigo-50">
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="text-xs">Kontak</span>
              </Button>
              <Button variant="outline" className="h-12 flex-col space-y-1 border-orange-200 hover:bg-orange-50">
                <Package className="w-4 h-4 text-orange-600" />
                <span className="text-xs">Inventori</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;