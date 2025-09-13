import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Users, 
  Search, 
  RefreshCw, 
  Mail,
  Phone,
  Filter,
  Building,
  UserCheck,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import ContactForm from './ContactForm';

const ContactsPage = ({ API, currentCompany, refreshTrigger }) => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');

  const fetchContacts = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      
      const response = await axios.get(`${API}/contacts`);
      
      console.log('Contacts API Response:', response.data); // Debug log
      
      // Handle different response structures from Kledo API
      let contactData = [];
      
      if (response.data) {
        // Check if it's the Kledo API format with nested data
        if (response.data.data && Array.isArray(response.data.data)) {
          contactData = response.data.data;
        }
        // Check if it's direct array format
        else if (Array.isArray(response.data)) {
          contactData = response.data;
        }
        // Check if it's wrapped in another data property
        else if (response.data.data && response.data.data.data && Array.isArray(response.data.data.data)) {
          contactData = response.data.data.data;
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
          contactData = findArray(response.data);
        }
      }
      
      // Ensure we have an array
      if (!Array.isArray(contactData)) {
        contactData = [];
      }
      
      console.log('Processed contact data:', contactData); // Debug log
      
      setContacts(contactData);
      setFilteredContacts(contactData);
      
      if (showToast) {
        toast.success(`Data kontak berhasil diperbarui (${contactData.length} contact)`);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
      toast.error('Gagal memuat data kontak');
      setContacts([]);
      setFilteredContacts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateContact = () => {
    setEditingContact(null);
    setShowForm(true);
  };

  const handleEditContact = (contact) => {
    setEditingContact(contact);
    setShowForm(true);
  };

  const handleDeleteContact = async (contact) => {
    if (window.confirm(`Are you sure you want to delete contact ${contact.name}?`)) {
      try {
        await axios.delete(`${API}/contacts/${contact.id}`);
        toast.success('Contact deleted successfully');
        fetchContacts();
      } catch (error) {
        console.error('Error deleting contact:', error);
        toast.error('Failed to delete contact');
      }
    }
  };

  const handleFormSave = (savedContact) => {
    fetchContacts();
    setShowForm(false);
    setEditingContact(null);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingContact(null);
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  // Refresh data when company changes or refresh trigger changes
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchContacts(true);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (currentCompany) {
      fetchContacts(true);
    }
  }, [currentCompany]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = contacts.filter(contact =>
        (contact.name && contact.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (contact.email && contact.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (contact.phone && contact.phone.includes(searchTerm)) ||
        (contact.company && contact.company.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredContacts(filtered);
    } else {
      setFilteredContacts(contacts);
    }
  }, [searchTerm, contacts]);

  const handleRefresh = () => {
    fetchContacts(true);
  };

  const getContactTypeColor = (type) => {
    const typeColors = {
      'customer': 'bg-green-100 text-green-700',
      'vendor': 'bg-blue-100 text-blue-700',
      'supplier': 'bg-purple-100 text-purple-700',
      'both': 'bg-orange-100 text-orange-700'
    };
    return typeColors[type?.toLowerCase()] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="space-y-6 fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Kontak</h1>
            <p className="text-gray-600">Kelola customer dan vendor</p>
          </div>
        </div>
        <Card className="loading-skeleton h-96"></Card>
      </div>
    );
  }

  const customerCount = Array.isArray(filteredContacts) ? filteredContacts.filter(c => c.type?.toLowerCase() === 'customer' || c.type?.toLowerCase() === 'both').length : 0;
  const vendorCount = Array.isArray(filteredContacts) ? filteredContacts.filter(c => c.type?.toLowerCase() === 'vendor' || c.type?.toLowerCase() === 'supplier' || c.type?.toLowerCase() === 'both').length : 0;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Kontak</h1>
          <p className="text-gray-600">
            Kelola customer, vendor, dan supplier
            {currentCompany && (
              <span className="text-indigo-600 font-medium"> - {currentCompany.name}</span>
            )}
          </p>
        </div>
        
        <div className="flex space-x-3">
          <Button 
            onClick={handleCreateContact}
            className="bg-blue-600 hover:bg-blue-700 text-white btn-hover"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Contact
          </Button>
          <Button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-indigo-600 hover:bg-indigo-700 text-white btn-hover"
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
                <p className="text-sm font-medium text-gray-600 mb-1">Total Kontak</p>
                <p className="text-2xl font-bold text-gray-900">{Array.isArray(filteredContacts) ? filteredContacts.length : 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50">
                <Users className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Customer</p>
                <p className="text-2xl font-bold text-gray-900">{customerCount}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <UserCheck className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Vendor</p>
                <p className="text-2xl font-bold text-gray-900">{vendorCount}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50">
                <Building className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Aktif</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Array.isArray(filteredContacts) ? filteredContacts.filter(c => c.status !== 'inactive').length : 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <Users className="w-6 h-6 text-green-600" />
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
                placeholder="Cari berdasarkan nama, email, telepon, atau perusahaan..."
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
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Daftar Kontak</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!Array.isArray(filteredContacts) || filteredContacts.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">Tidak ada data kontak</p>
              <p className="text-sm">Data kontak akan muncul di sini setelah tersedia</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">Nama</th>
                    <th className="text-left">Perusahaan</th>
                    <th className="text-left">Email</th>
                    <th className="text-left">Telepon</th>
                    <th className="text-left">Tipe</th>
                    <th className="text-left">Status</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredContacts) ? filteredContacts.map((contact, index) => (
                    <tr key={contact.id || index}>
                      <td>
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                            <span className="text-indigo-600 font-medium text-sm">
                              {contact.name ? contact.name.charAt(0).toUpperCase() : 'N'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{contact.name || 'N/A'}</p>
                            {contact.code && (
                              <p className="text-sm text-gray-500">ID: {contact.code}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center space-x-2">
                          {contact.company && <Building className="w-4 h-4 text-gray-400" />}
                          <span>{contact.company || '-'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center space-x-2">
                          {contact.email && <Mail className="w-4 h-4 text-gray-400" />}
                          <span className="text-blue-600">{contact.email || '-'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center space-x-2">
                          {contact.phone && <Phone className="w-4 h-4 text-gray-400" />}
                          <span>{contact.phone || '-'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getContactTypeColor(contact.type)}`}>
                          {contact.type || 'N/A'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${contact.status === 'inactive' ? 'status-overdue' : 'status-paid'}`}>
                          {contact.status === 'inactive' ? 'Tidak Aktif' : 'Aktif'}
                        </span>
                      </td>
                      <td>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditContact(contact)}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteContact(contact)}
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
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-screen overflow-y-auto">
            <ContactForm
              contact={editingContact}
              onSave={handleFormSave}
              onCancel={handleFormCancel}
              isEdit={!!editingContact}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactsPage;