import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const InvoiceForm = ({ invoice = null, onSave, onCancel, isEdit = false }) => {
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({
    contact_id: '',
    trans_date: new Date().toISOString().split('T')[0],
    due_date: '',
    memo: '',
    items: [
      {
        product_id: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        total: 0
      }
    ]
  });

  useEffect(() => {
    fetchContacts();
    fetchProducts();
    
    if (isEdit && invoice) {
      setFormData({
        contact_id: invoice.contact_id || '',
        trans_date: invoice.trans_date || '',
        due_date: invoice.due_date || '',
        memo: invoice.memo || '',
        items: invoice.items || formData.items
      });
    }
  }, [invoice, isEdit]);

  const fetchContacts = async () => {
    try {
      const response = await axios.get(`${API}/contacts?per_page=100`);
      
      // Handle different response structures
      let contactData = [];
      if (response.data) {
        if (response.data.data && Array.isArray(response.data.data)) {
          contactData = response.data.data;
        } else if (Array.isArray(response.data)) {
          contactData = response.data;
        }
      }
      
      setContacts(Array.isArray(contactData) ? contactData : []);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      setContacts([]);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/inventory/products?per_page=100`);
      
      // Handle different response structures
      let productData = [];
      if (response.data) {
        if (response.data.data && Array.isArray(response.data.data)) {
          productData = response.data.data;
        } else if (Array.isArray(response.data)) {
          productData = response.data;
        }
      }
      
      setProducts(Array.isArray(productData) ? productData : []);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = {
      ...newItems[index],
      [field]: value
    };
    
    // Calculate total for this item
    if (field === 'quantity' || field === 'unit_price') {
      const quantity = field === 'quantity' ? value : newItems[index].quantity;
      const unitPrice = field === 'unit_price' ? value : newItems[index].unit_price;
      newItems[index].total = quantity * unitPrice;
    }
    
    setFormData(prev => ({
      ...prev,
      items: newItems
    }));
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, {
        product_id: '',
        description: '',
        quantity: 1,
        unit_price: 0,
        total: 0
      }]
    }));
  };

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  const calculateSubTotal = () => {
    return formData.items.reduce((sum, item) => sum + (item.total || 0), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...formData,
        subtotal: calculateSubTotal(),
        total_amount: calculateSubTotal(), // Simplified, no tax calculation
        amount_after_tax: calculateSubTotal()
      };

      let response;
      if (isEdit && invoice) {
        response = await axios.put(`${API}/sales/invoices/${invoice.id}`, payload);
      } else {
        response = await axios.post(`${API}/sales/invoices`, payload);
      }

      if (response.data.success !== false) {
        toast.success(isEdit ? 'Invoice updated successfully' : 'Invoice created successfully');
        onSave && onSave(response.data);
      } else {
        toast.error(response.data.message || 'Failed to save invoice');
      }
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast.error('Failed to save invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>{isEdit ? 'Edit Invoice' : 'Create New Invoice'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Invoice Header */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer
              </label>
              <select
                value={formData.contact_id}
                onChange={(e) => handleInputChange('contact_id', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select Customer</option>
                {Array.isArray(contacts) && contacts.map(contact => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name} - {contact.company || 'N/A'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Invoice Date
              </label>
              <input
                type="date"
                value={formData.trans_date}
                onChange={(e) => handleInputChange('trans_date', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Due Date
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => handleInputChange('due_date', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Memo/Notes
              </label>
              <input
                type="text"
                value={formData.memo}
                onChange={(e) => handleInputChange('memo', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional memo"
              />
            </div>
          </div>

          {/* Invoice Items */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Invoice Items</h3>
              <Button type="button" onClick={addItem} className="bg-green-600 hover:bg-green-700">
                Add Item
              </Button>
            </div>

            <div className="space-y-4">
              {formData.items.map((item, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-6 gap-4 p-4 border border-gray-200 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product
                    </label>
                    <select
                      value={item.product_id}
                      onChange={(e) => {
                        handleItemChange(index, 'product_id', e.target.value);
                        // Auto-fill description and price if product is selected
                        const selectedProduct = products.find(p => p.id == e.target.value);
                        if (selectedProduct) {
                          handleItemChange(index, 'description', selectedProduct.name);
                          handleItemChange(index, 'unit_price', selectedProduct.price || selectedProduct.base_price || 0);
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Product</option>
                      {Array.isArray(products) && products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Item description"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit Price
                    </label>
                    <input
                      type="number"
                      value={item.unit_price}
                      onChange={(e) => handleItemChange(index, 'unit_price', parseFloat(e.target.value) || 0)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total
                    </label>
                    <input
                      type="number"
                      value={item.total}
                      readOnly
                      className="w-full p-2 border border-gray-300 rounded-md bg-gray-50"
                    />
                  </div>

                  <div className="flex items-end">
                    {formData.items.length > 1 && (
                      <Button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="bg-red-600 hover:bg-red-700 w-full"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Invoice Total */}
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-lg font-medium text-gray-900">Total Amount:</span>
                <span className="text-xl font-bold text-blue-600">
                  Rp {calculateSubTotal().toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <Button
              type="button"
              onClick={onCancel}
              className="bg-gray-500 hover:bg-gray-600"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? 'Saving...' : (isEdit ? 'Update Invoice' : 'Create Invoice')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default InvoiceForm;