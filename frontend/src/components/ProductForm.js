import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { toast } from './hooks/use-toast';

const API = process.env.REACT_APP_BACKEND_URL;

const ProductForm = ({ product = null, onSave, onCancel, isEdit = false }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    category: '',
    unit_id: 1,
    base_price: 0,
    price: 0,
    qty: 0,
    hpp: 0,
    is_track: true
  });

  useEffect(() => {
    if (isEdit && product) {
      setFormData({
        name: product.name || '',
        code: product.code || '',
        description: product.description || '',
        category: product.category || '',
        unit_id: product.unit_id || 1,
        base_price: product.base_price || 0,
        price: product.price || product.selling_price || 0,
        qty: product.qty || product.stock || 0,
        hpp: product.hpp || 0,
        is_track: product.is_track !== undefined ? product.is_track : true
      });
    }
  }, [product, isEdit]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let response;
      if (isEdit && product) {
        response = await axios.put(`${API}/inventory/products/${product.id}`, formData);
      } else {
        response = await axios.post(`${API}/inventory/products`, formData);
      }

      if (response.data.success !== false) {
        toast.success(isEdit ? 'Product updated successfully' : 'Product created successfully');
        onSave && onSave(response.data);
      } else {
        toast.error(response.data.message || 'Failed to save product');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error('Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>{isEdit ? 'Edit Product' : 'Create New Product'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Code/SKU
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => handleInputChange('code', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                rows="3"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., Material, Service, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Unit ID
              </label>
              <input
                type="number"
                value={formData.unit_id}
                onChange={(e) => handleInputChange('unit_id', parseInt(e.target.value) || 1)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Base Price
              </label>
              <input
                type="number"
                value={formData.base_price}
                onChange={(e) => handleInputChange('base_price', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selling Price *
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => handleInputChange('price', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock Quantity
              </label>
              <input
                type="number"
                value={formData.qty}
                onChange={(e) => handleInputChange('qty', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                HPP (Cost of Goods Sold)
              </label>
              <input
                type="number"
                value={formData.hpp}
                onChange={(e) => handleInputChange('hpp', parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min="0"
                step="0.01"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_track"
                  checked={formData.is_track}
                  onChange={(e) => handleInputChange('is_track', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="is_track" className="ml-2 block text-sm text-gray-900">
                  Track inventory for this product
                </label>
              </div>
            </div>
          </div>

          {/* Product Summary */}
          <div className="mt-6 bg-gray-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Product Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Base Price:</span>
                <div className="font-medium">Rp {formData.base_price.toLocaleString('id-ID')}</div>
              </div>
              <div>
                <span className="text-gray-500">Selling Price:</span>
                <div className="font-medium">Rp {formData.price.toLocaleString('id-ID')}</div>
              </div>
              <div>
                <span className="text-gray-500">Stock Qty:</span>
                <div className="font-medium">{formData.qty}</div>
              </div>
              <div>
                <span className="text-gray-500">Profit Margin:</span>
                <div className="font-medium">
                  {formData.base_price > 0 ? 
                    `${(((formData.price - formData.base_price) / formData.base_price) * 100).toFixed(1)}%` 
                    : 'N/A'}
                </div>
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
              {loading ? 'Saving...' : (isEdit ? 'Update Product' : 'Create Product')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ProductForm;