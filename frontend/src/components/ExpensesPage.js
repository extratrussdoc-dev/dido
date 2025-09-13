import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Receipt, 
  Search, 
  RefreshCw, 
  DollarSign,
  Filter,
  Calendar,
  TrendingUp,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import ExpenseForm from './ExpenseForm';

const ExpensesPage = ({ API, currentCompany, refreshTrigger }) => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchExpenses = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/expenses`);
      
      console.log('Expenses API Response:', response.data); // Debug log
      
      // Handle different response structures from Kledo API
      let expenseData = [];
      
      if (response.data) {
        // Check if it's the Kledo API format with nested data
        if (response.data.data && Array.isArray(response.data.data)) {
          expenseData = response.data.data;
        }
        // Check if it's direct array format
        else if (Array.isArray(response.data)) {
          expenseData = response.data;
        }
        // Check if it's wrapped in another data property
        else if (response.data.data && response.data.data.data && Array.isArray(response.data.data.data)) {
          expenseData = response.data.data.data;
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
          expenseData = findArray(response.data);
        }
      }
      
      // Ensure we have an array
      if (!Array.isArray(expenseData)) {
        expenseData = [];
      }
      
      console.log('Processed expense data:', expenseData); // Debug log
      
      setExpenses(expenseData);
      setFilteredExpenses(expenseData);
      
      if (showToast) {
        toast.success(`Data biaya berhasil diperbarui (${expenseData.length} expense)`);
      }
    } catch (error) {
      console.error('Error fetching expenses:', error);
      toast.error('Gagal memuat data biaya');
      setExpenses([]);
      setFilteredExpenses([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateExpense = () => {
    setEditingExpense(null);
    setShowForm(true);
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setShowForm(true);
  };

  const handleDeleteExpense = async (expense) => {
    if (window.confirm(`Are you sure you want to delete this expense?`)) {
      try {
        await axios.delete(`${API}/expenses/${expense.id}`);
        toast.success('Expense deleted successfully');
        fetchExpenses();
      } catch (error) {
        console.error('Error deleting expense:', error);
        toast.error('Failed to delete expense');
      }
    }
  };

  const handleFormSave = (savedExpense) => {
    fetchExpenses();
    setShowForm(false);
    setEditingExpense(null);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingExpense(null);
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchExpenses(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchExpenses(true);
    }
  }, [currentCompany]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = expenses.filter(expense =>
        (expense.description && expense.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (expense.category && expense.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (expense.contact && expense.contact.name && expense.contact.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredExpenses(filtered);
    } else {
      setFilteredExpenses(expenses);
    }
  }, [searchTerm, expenses]);

  const handleRefresh = () => {
    fetchExpenses(true);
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

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Biaya</h1>
            <p className="text-gray-600">Kelola pengeluaran bisnis</p>
          </div>
        </div>
        <Card className="loading-skeleton h-96"></Card>
      </div>
    );
  }

  const totalExpenses = Array.isArray(filteredExpenses) ? filteredExpenses.reduce((sum, expense) => sum + (parseFloat(expense.amount || expense.amount_after_tax) || 0), 0) : 0;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Biaya</h1>
          <p className="text-gray-600">
            Kelola dan pantau pengeluaran bisnis Anda
            {currentCompany && (
              <span className="text-red-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <div className="flex space-x-3">
          <Button 
            onClick={handleCreateExpense}
            className="bg-blue-600 hover:bg-blue-700 text-white btn-hover"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Expense
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-red-600 hover:bg-red-700 text-white btn-hover"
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
                <p className="text-sm font-medium text-gray-600 mb-1">Total Biaya</p>
                <p className="text-2xl font-bold text-gray-900">{Array.isArray(filteredExpenses) ? filteredExpenses.length : 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50">
                <Receipt className="w-6 h-6 text-red-600" />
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
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-red-50">
                <DollarSign className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Rata-rata</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(Array.isArray(filteredExpenses) && filteredExpenses.length > 0 ? totalExpenses / filteredExpenses.length : 0)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-orange-50">
                <TrendingUp className="w-6 h-6 text-orange-600" />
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
                placeholder="Cari berdasarkan deskripsi, kategori, atau vendor..."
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
            <Receipt className="w-5 h-5 text-red-600" />
            <span>Daftar Pengeluaran</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(filteredExpenses) || filteredExpenses.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">Tidak ada data biaya</p>
              <p className="text-sm">Data pengeluaran akan muncul di sini setelah tersedia</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">Tanggal</th>
                    <th className="text-left">Deskripsi</th>
                    <th className="text-left">Kategori</th>
                    <th className="text-left">Vendor</th>
                    <th className="text-left">Jumlah</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredExpenses) ? filteredExpenses.map((expense, index) => (
                    <tr key={expense.id || index}>
                      <td>{formatDate(expense.trans_date || expense.date || expense.created_at)}</td>
                      <td>
                        <div>
                          <p className="font-medium">{expense.description || expense.memo || 'N/A'}</p>
                          {(expense.reference || expense.ref_number) && (
                            <p className="text-sm text-gray-500">Ref: {expense.reference || expense.ref_number}</p>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                          {expense.category || expense.account?.name || 'Umum'}
                        </span>
                      </td>
                      <td>
                        {expense.contact ? (
                          <div>
                            <p className="font-medium">{expense.contact.name}</p>
                            <p className="text-sm text-gray-500">{expense.contact.email}</p>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="font-medium text-red-600">
                        {formatCurrency(expense.amount_after_tax || expense.amount || expense.total_amount)}
                      </td>
                      <td>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditExpense(expense)}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteExpense(expense)}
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

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-screen overflow-y-auto">
            <ExpenseForm
              expense={editingExpense}
              onSave={handleFormSave}
              onCancel={handleFormCancel}
              isEdit={!!editingExpense}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;