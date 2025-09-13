import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { 
  BarChart3, 
  RefreshCw, 
  FileText,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Download
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const ReportsPage = ({ API }) => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReports = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/reports/finance`);
      
      if (response.data) {
        setReports(response.data);
      } else {
        setReports(null);
      }
      
      if (showToast) {
        toast.success('Laporan berhasil diperbarui');
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Gagal memuat laporan');
      setReports(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleRefresh = () => {
    fetchReports(true);
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getCurrentMonth = () => {
    return new Date().toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Laporan</h1>
            <p className="text-gray-600">Analisis keuangan dan bisnis</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="loading-skeleton h-64"></Card>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Laporan</h1>
          <p className="text-gray-600">Analisis keuangan dan performa bisnis</p>
        </div>
        
        <div className="flex space-x-3">
          <Button variant="outline" className="border-gray-300">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-teal-600 hover:bg-teal-700 text-white btn-hover"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memperbarui...' : 'Perbarui Data'}
          </Button>
        </div>
      </div>

      {/* Period Selection */}
      <Card className="glass-card border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-teal-600" />
              <div>
                <h3 className="font-semibold text-gray-900">Periode Laporan</h3>
                <p className="text-sm text-gray-600">{getCurrentMonth()}</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              Ubah Periode
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Pendapatan</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(reports?.total_revenue || 0)}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                  <span className="text-sm text-green-600">+12% dari bulan lalu</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Pengeluaran</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(reports?.total_expenses || 0)}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
                  <span className="text-sm text-red-600">+5% dari bulan lalu</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-red-50">
                <TrendingDown className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Laba Bersih</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency((reports?.total_revenue || 0) - (reports?.total_expenses || 0))}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-4 h-4 text-blue-500 mr-1" />
                  <span className="text-sm text-blue-600">+8% dari bulan lalu</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Margin Laba</p>
                <p className="text-2xl font-bold text-purple-600">
                  {reports?.total_revenue 
                    ? `${(((reports.total_revenue - reports.total_expenses) / reports.total_revenue) * 100).toFixed(1)}%`
                    : '0%'
                  }
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-4 h-4 text-purple-500 mr-1" />
                  <span className="text-sm text-purple-600">+2% dari bulan lalu</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-purple-50">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Report */}
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-green-600" />
              <span>Laporan Penjualan</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm text-green-600 font-medium">Total Penjualan</p>
                  <p className="text-xl font-bold text-green-700">
                    {formatCurrency(reports?.sales_total || 0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-600">Invoice Terbit</p>
                  <p className="text-lg font-semibold text-green-700">
                    {reports?.sales_count || 0}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-between items-center p-4 bg-yellow-50 rounded-lg">
                <div>
                  <p className="text-sm text-yellow-600 font-medium">Pembayaran Tertunda</p>
                  <p className="text-xl font-bold text-yellow-700">
                    {formatCurrency(reports?.pending_payments || 0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-yellow-600">Invoice Pending</p>
                  <p className="text-lg font-semibold text-yellow-700">
                    {reports?.pending_invoices || 0}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Purchase Report */}
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-purple-600" />
              <span>Laporan Pembelian</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                <div>
                  <p className="text-sm text-purple-600 font-medium">Total Pembelian</p>
                  <p className="text-xl font-bold text-purple-700">
                    {formatCurrency(reports?.purchase_total || 0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-purple-600">Invoice Pembelian</p>
                  <p className="text-lg font-semibold text-purple-700">
                    {reports?.purchase_count || 0}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-between items-center p-4 bg-red-50 rounded-lg">
                <div>
                  <p className="text-sm text-red-600 font-medium">Hutang Dagang</p>
                  <p className="text-xl font-bold text-red-700">
                    {formatCurrency(reports?.accounts_payable || 0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-red-600">Jatuh Tempo</p>
                  <p className="text-lg font-semibold text-red-700">
                    {reports?.overdue_purchases || 0}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Top Customer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">Data akan tersedia setelah integrasi lengkap</p>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Produk Terlaris</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">Data akan tersedia setelah integrasi lengkap</p>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Trend Bulanan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">Data akan tersedia setelah integrasi lengkap</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsPage;