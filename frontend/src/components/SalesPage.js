import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  ShoppingCart, 
  Search, 
  RefreshCw, 
  FileText, 
  Calendar,
  DollarSign,
  Filter,
  Plus,
  Edit,
  Trash2,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import InvoiceForm from './InvoiceForm';

const SalesPage = ({ API, currentCompany, refreshTrigger }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchInvoices = async (showToast = false, page = currentPage) => {
    try {
      if (showToast) setRefreshing(true);
      
      const params = {
        page: page,
        per_page: 15,
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter && { status: statusFilter })
      };
      
      const response = await axios.get(`${API}/sales/invoices`, { params });
      
      console.log('API Response:', response.data); // Debug log
      
      // Handle different response structures from Kledo API
      let invoiceData = [];
      
      if (response.data) {
        // Check if it's the Kledo API format with nested data
        if (response.data.data && Array.isArray(response.data.data)) {
          invoiceData = response.data.data;
        }
        // Check if it's direct array format
        else if (Array.isArray(response.data)) {
          invoiceData = response.data;
        }
        // Check if it's wrapped in another data property
        else if (response.data.data && response.data.data.data && Array.isArray(response.data.data.data)) {
          invoiceData = response.data.data.data;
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
          invoiceData = findArray(response.data);
        }
      }
      
      // Ensure we have an array
      if (!Array.isArray(invoiceData)) {
        invoiceData = [];
      }
      
      console.log('Processed invoice data:', invoiceData); // Debug log
      
      setInvoices(invoiceData);
      setFilteredInvoices(invoiceData);
      
      // Handle pagination
      if (response.data.current_page) {
        setCurrentPage(response.data.current_page);
        setTotalPages(response.data.last_page || 1);
      }

      if (showToast) {
        toast.success(`Data penjualan berhasil diperbarui (${invoiceData.length} invoice)`);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast.error('Gagal memuat data penjualan');
      setInvoices([]);
      setFilteredInvoices([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateInvoice = () => {
    setEditingInvoice(null);
    setShowForm(true);
  };

  const handleEditInvoice = (invoice) => {
    setEditingInvoice(invoice);
    setShowForm(true);
  };

  const handleDeleteInvoice = async (invoice) => {
    if (window.confirm(`Are you sure you want to delete invoice ${invoice.ref_number || invoice.invoice_number}?`)) {
      try {
        await axios.delete(`${API}/sales/invoices/${invoice.id}`);
        toast.success('Invoice deleted successfully');
        fetchInvoices();
      } catch (error) {
        console.error('Error deleting invoice:', error);
        toast.error('Failed to delete invoice');
      }
    }
  };

  const handleFormSave = (savedInvoice) => {
    fetchInvoices();
    setShowForm(false);
    setEditingInvoice(null);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingInvoice(null);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchInvoices(false, newPage);
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchInvoices(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchInvoices(true);
    }
  }, [currentCompany]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = invoices.filter(invoice =>
        (invoice.invoice_number && invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (invoice.contact && invoice.contact.name && invoice.contact.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (invoice.contact && invoice.contact.email && invoice.contact.email.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredInvoices(filtered);
    } else {
      setFilteredInvoices(invoices);
    }
  }, [searchTerm, invoices]);

  const handleRefresh = () => {
    fetchInvoices(true);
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
      'draft': { class: 'status-pending', text: 'Draft' },
      'sent': { class: 'status-pending', text: 'Terkirim' }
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
            <h1 className="text-3xl font-bold text-gray-900">Penjualan</h1>
            <p className="text-gray-600">Kelola invoice dan penjualan</p>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Penjualan</h1>
          <p className="text-gray-600">
            Kelola invoice dan data penjualan
            {currentCompany && (
              <span className="text-blue-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <div className="flex space-x-3">
          <Button 
            onClick={handleCreateInvoice}
            className="bg-blue-600 hover:bg-blue-700 text-white btn-hover"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Invoice
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-green-600 hover:bg-green-700 text-white btn-hover"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memperbarui...' : 'Perbarui Data'}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Invoice</p>
                <p className="text-2xl font-bold text-gray-900">{Array.isArray(filteredInvoices) ? filteredInvoices.length : 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <FileText className="w-6 h-6 text-green-600" />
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
                  {formatCurrency(Array.isArray(filteredInvoices) ? filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount || inv.amount_after_tax) || 0), 0) : 0)}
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
                  {Array.isArray(filteredInvoices) ? filteredInvoices.filter(inv => inv.status?.toLowerCase() === 'paid' || inv.status_id === 2).length : 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <ShoppingCart className="w-6 h-6 text-green-600" />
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
                placeholder="Cari berdasarkan nomor invoice, nama customer, atau email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 search-input"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="glass-card border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ShoppingCart className="w-5 h-5 text-green-600" />
            <span>Daftar Invoice Penjualan</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(filteredInvoices) || filteredInvoices.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">Tidak ada data invoice</p>
              <p className="text-sm">Data penjualan akan muncul di sini setelah tersedia</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">No. Invoice</th>
                    <th className="text-left">Customer</th>
                    <th className="text-left">Tanggal</th>
                    <th className="text-left">Total</th>
                    <th className="text-left">Status</th>
                    <th className="text-left">Jatuh Tempo</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredInvoices) ? filteredInvoices.map((invoice, index) => (
                    <tr key={invoice.id || index}>
                      <td className="font-medium text-blue-600">
                        {invoice.ref_number || invoice.invoice_number || `INV-${index + 1}`}
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">{invoice.contact?.name || 'N/A'}</p>
                          <p className="text-sm text-gray-500">{invoice.contact?.email || ''}</p>
                        </div>
                      </td>
                      <td>{formatDate(invoice.trans_date || invoice.invoice_date)}</td>
                      <td className="font-medium">{formatCurrency(invoice.amount_after_tax || invoice.total_amount)}</td>
                      <td>{getStatusBadge(invoice.status || (invoice.status_id === 2 ? 'paid' : 'pending'))}</td>
                      <td>{formatDate(invoice.due_date)}</td>
                      <td>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditInvoice(invoice)}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteInvoice(invoice)}
                            className="text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )) : null}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center space-x-2 mt-6">
          <Button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            variant="outline"
          >
            Previous
          </Button>
          <span className="flex items-center px-3 py-2 text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            variant="outline"
          >
            Next
          </Button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-screen overflow-y-auto">
            <InvoiceForm
              invoice={editingInvoice}
              onSave={handleFormSave}
              onCancel={handleFormCancel}
              isEdit={!!editingInvoice}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesPage;