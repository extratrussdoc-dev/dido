import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Package, 
  Search, 
  RefreshCw, 
  DollarSign,
  Filter,
  AlertTriangle,
  TrendingUp,
  Boxes,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import ProductForm from './ProductForm';

const InventoryPage = ({ API, currentCompany, refreshTrigger }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchProducts = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/inventory/products`);
      
      console.log('Products API Response:', response.data); // Debug log
      
      // Handle different response structures from Kledo API
      let productData = [];
      
      if (response.data) {
        // Check if it's the Kledo API format with nested data
        if (response.data.data && Array.isArray(response.data.data)) {
          productData = response.data.data;
        }
        // Check if it's direct array format
        else if (Array.isArray(response.data)) {
          productData = response.data;
        }
        // Check if it's wrapped in another data property
        else if (response.data.data && response.data.data.data && Array.isArray(response.data.data.data)) {
          productData = response.data.data.data;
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
          productData = findArray(response.data);
        }
      }
      
      // Ensure we have an array
      if (!Array.isArray(productData)) {
        productData = [];
      }
      
      console.log('Processed product data:', productData); // Debug log
      
      setProducts(productData);
      setFilteredProducts(productData);
      
      if (showToast) {
        toast.success(`Data inventori berhasil diperbarui (${productData.length} product)`);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Gagal memuat data inventori');
      setProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateProduct = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDeleteProduct = async (product) => {
    if (window.confirm(`Are you sure you want to delete product ${product.name}?`)) {
      try {
        await axios.delete(`${API}/inventory/products/${product.id}`);
        toast.success('Product deleted successfully');
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        toast.error('Failed to delete product');
      }
    }
  };

  const handleFormSave = (savedProduct) => {
    fetchProducts();
    setShowForm(false);
    setEditingProduct(null);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchProducts(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchProducts(true);
    }
  }, [currentCompany]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = products.filter(product =>
        (product.name && product.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (product.sku && product.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (product.category && product.category.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [searchTerm, products]);

  const handleRefresh = () => {
    fetchProducts(true);
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getStockStatus = (stock, minStock = 0) => {
    if (stock <= minStock) {
      return { class: 'text-red-600 bg-red-50', text: 'Stok Habis' };
    } else if (stock <= minStock * 2) {
      return { class: 'text-orange-600 bg-orange-50', text: 'Stok Rendah' };
    }
    return { class: 'text-green-600 bg-green-50', text: 'Stok Tersedia' };
  };

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventori</h1>
            <p className="text-gray-600">Kelola produk dan stok</p>
          </div>
        </div>
        <Card className="loading-skeleton h-96"></Card>
      </div>
    );
  }

  const totalProducts = Array.isArray(filteredProducts) ? filteredProducts.length : 0;
  const totalValue = Array.isArray(filteredProducts) ? filteredProducts.reduce((sum, product) => 
    sum + ((parseFloat(product.selling_price || product.price) || 0) * (parseFloat(product.stock || product.qty) || 0)), 0
  ) : 0;
  const lowStockCount = Array.isArray(filteredProducts) ? filteredProducts.filter(product => 
    (parseFloat(product.stock || product.qty) || 0) <= (parseFloat(product.min_stock) || 5)
  ).length : 0;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Inventori</h1>
          <p className="text-gray-600">
            Kelola produk dan pantau stok
            {currentCompany && (
              <span className="text-orange-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <div className="flex space-x-3">
          <Button 
            onClick={handleCreateProduct}
            className="bg-blue-600 hover:bg-blue-700 text-white btn-hover"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Product
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-orange-600 hover:bg-orange-700 text-white btn-hover"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Memperbarui...' : 'Perbarui Data'}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Total Produk</p>
                <p className="text-2xl font-bold text-gray-900">{totalProducts}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-50">
                <Package className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Nilai Inventori</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(totalValue)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Stok Rendah</p>
                <p className="text-2xl font-bold text-red-600">{lowStockCount}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Kategori</p>
                <p className="text-2xl font-bold text-gray-900">
                  {new Set((filteredProducts || []).map(p => p.category).filter(Boolean)).size}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50">
                <Boxes className="w-6 h-6 text-purple-600" />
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
                placeholder="Cari berdasarkan nama produk, SKU, atau kategori..."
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
            <Package className="w-5 h-5 text-orange-600" />
            <span>Daftar Produk</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(filteredProducts) || filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">Tidak ada data produk</p>
              <p className="text-sm">Data inventori akan muncul di sini setelah tersedia</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">Produk</th>
                    <th className="text-left">SKU</th>
                    <th className="text-left">Kategori</th>
                    <th className="text-left">Stok</th>
                    <th className="text-left">Harga Jual</th>
                    <th className="text-left">Status</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredProducts) ? filteredProducts.map((product, index) => {
                    const stock = parseFloat(product.stock || product.qty) || 0;
                    const minStock = parseFloat(product.min_stock) || 5;
                    const stockStatus = getStockStatus(stock, minStock);
                    
                    return (
                      <tr key={product.id || index}>
                        <td>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                              <Package className="w-5 h-5 text-orange-600" />
                            </div>
                            <div>
                              <p className="font-medium">{product.name || 'N/A'}</p>
                              {product.description && (
                                <p className="text-sm text-gray-500 truncate max-w-xs">
                                  {product.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <code className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                            {product.sku || product.code || 'N/A'}
                          </code>
                        </td>
                        <td>
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs">
                            {product.category || 'Umum'}
                          </span>
                        </td>
                        <td>
                          <div>
                            <p className="font-medium">{stock.toLocaleString('id-ID')}</p>
                            <p className="text-sm text-gray-500">
                              Min: {minStock.toLocaleString('id-ID')}
                            </p>
                          </div>
                        </td>
                        <td className="font-medium">
                          {formatCurrency(product.selling_price || product.price || product.base_price)}
                        </td>
                        <td>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${stockStatus.class}`}>
                            {stockStatus.text}
                          </span>
                        </td>
                        <td>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditProduct(product)}
                              className="text-blue-600 border-blue-200 hover:bg-blue-50"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteProduct(product)}
                              className="text-red-600 border-red-200 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : null}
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
            <ProductForm
              product={editingProduct}
              onSave={handleFormSave}
              onCancel={handleFormCancel}
              isEdit={!!editingProduct}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;