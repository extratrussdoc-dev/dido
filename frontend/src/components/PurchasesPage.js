import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  ShoppingBag, 
  Search, 
  RefreshCw, 
  FileText, 
  DollarSign,
  Filter,
  Package
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const PurchasesPage = ({ API, currentCompany, refreshTrigger }) => {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPurchases, setFilteredPurchases] = useState([]);

  const fetchPurchases = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/purchases/invoices`);
      
      console.log('Purchases API Response:', response.data); // Debug log
      
      // Handle different response structures from Kledo API
      let purchaseData = [];
      
      if (response.data) {
        // Check if it's the Kledo API format with nested data
        if (response.data.data && Array.isArray(response.data.data)) {
          purchaseData = response.data.data;
        }
        // Check if it's direct array format
        else if (Array.isArray(response.data)) {
          purchaseData = response.data;
        }
        // Check if it's wrapped in another data property
        else if (response.data.data && response.data.data.data && Array.isArray(response.data.data.data)) {
          purchaseData = response.data.data.data;
        }
        // Fallback: try to find any array in the response
        else {
          const findArray = (obj) => {
            if (Array.isArray(obj)) return obj;
            if (typeof obj === 'object' && obj !== null) {
              for (const key in obj) {
                const result = findArray(obj[key]);
                if (result) return result;
              }
            }
            return [];
          };
          purchaseData = findArray(response.data);
        }
      }
      
      // Ensure we have an array
      if (!Array.isArray(purchaseData)) {
        purchaseData = [];
      }
      
      console.log('Processed purchase data:', purchaseData); // Debug log
      
      setPurchases(purchaseData);
      setFilteredPurchases(purchaseData);
      
      if (showToast) {
        toast.success(`Data pembelian berhasil diperbarui (${purchaseData.length} purchase)`);
      }
    } catch (error) {
      console.error('Error fetching purchases:', error);
      toast.error('Gagal memuat data pembelian');
      setPurchases([]);
      setFilteredPurchases([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchPurchases(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchPurchases(true);
    }
  }, [currentCompany]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = purchases.filter(purchase =>
        (purchase.invoice_number && purchase.invoice_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (purchase.contact && purchase.contact.name && purchase.contact.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredPurchases(filtered);
    } else {
      setFilteredPurchases(purchases);
    }
  }, [searchTerm, purchases]);

  const handleRefresh = () => {
    fetchPurchases(true);
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      return new Date(dateString).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      return dateString;
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'paid': { class: 'status-paid', text: 'Lunas' },
      'pending': { class: 'status-pending', text: 'Pending' },
      'overdue': { class: 'status-overdue', text: 'Jatuh Tempo' },
      'draft': { class: 'status-pending', text: 'Draft' }
    };
    
    const statusInfo = statusMap[status?.toLowerCase()] || { class: 'status-pending', text: status || 'Unknown' };
    
    return (
      <span className={`status-badge ${statusInfo.class}`}>
        {statusInfo.text}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Pembelian</h1>
            <p className="text-gray-600">Kelola invoice pembelian</p>
          </div>
        </div>
        <Card className="loading-skeleton h-96"></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pembelian</h1>
          <p className="text-gray-600">
            Kelola invoice dan data pembelian
            {currentCompany && (
              <span className="text-purple-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <Button 
          onClick={handleRefresh}
          disabled={refreshing}
          className="bg-purple-600 hover:bg-purple-700 text-white btn-hover"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Memperbarui...' : 'Perbarui Data'}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Pembelian</p>
                <p className="text-2xl font-bold text-gray-900">{Array.isArray(filteredPurchases) ? filteredPurchases.length : 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50">
                <Package className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Nilai</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(Array.isArray(filteredPurchases) ? filteredPurchases.reduce((sum, purchase) => sum + (parseFloat(purchase.total_amount || purchase.amount_after_tax) || 0), 0) : 0)}
                </p>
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
                <p className="text-sm font-medium text-gray-600 mb-1">Lunas</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Array.isArray(filteredPurchases) ? filteredPurchases.filter(purchase => purchase.status?.toLowerCase() === 'paid' || purchase.status_id === 2).length : 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <ShoppingBag className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="glass-card border-0 shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Cari berdasarkan nomor invoice atau nama supplier..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 search-input"
              />
            </div>
            <Button variant="outline" className="border-gray-300">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="glass-card border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-purple-600" />
            <span>Daftar Invoice Pembelian</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(filteredPurchases) || filteredPurchases.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">Tidak ada data pembelian</p>
              <p className="text-sm">Data pembelian akan muncul di sini setelah tersedia</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">No. Invoice</th>
                    <th className="text-left">Supplier</th>
                    <th className="text-left">Tanggal</th>
                    <th className="text-left">Total</th>
                    <th className="text-left">Status</th>
                    <th className="text-left">Jatuh Tempo</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredPurchases) ? filteredPurchases.map((purchase, index) => (
                    <tr key={purchase.id || index}>
                      <td className="font-medium text-purple-600">
                        {purchase.ref_number || purchase.invoice_number || `PUR-${index + 1}`}
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">{purchase.contact?.name || 'N/A'}</p>
                          <p className="text-sm text-gray-500">{purchase.contact?.email || ''}</p>
                        </div>
                      </td>
                      <td>{formatDate(purchase.trans_date || purchase.invoice_date)}</td>
                      <td className="font-medium">{formatCurrency(purchase.amount_after_tax || purchase.total_amount)}</td>
                      <td>{getStatusBadge(purchase.status || (purchase.status_id === 2 ? 'paid' : 'pending'))}</td>
                      <td>{formatDate(purchase.due_date)}</td>
                    </tr>
                  )) : null}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PurchasesPage;