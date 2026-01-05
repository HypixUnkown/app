import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Package, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function Stock({ user }) {
  const [stockLots, setStockLots] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    supplier_id: '',
    item_name: '',
    quantity_received: '',
    supplier_rate: '',
    selling_rate: '',
    commission_per_unit: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stockRes, suppliersRes] = await Promise.all([
        axios.get(`${API}/stock`),
        axios.get(`${API}/suppliers`)
      ]);
      setStockLots(stockRes.data);
      setSuppliers(suppliersRes.data);
    } catch (error) {
      toast.error('Failed to load stock data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/stock`, {
        ...formData,
        quantity_received: parseFloat(formData.quantity_received),
        supplier_rate: parseFloat(formData.supplier_rate),
        selling_rate: parseFloat(formData.selling_rate),
        commission_per_unit: parseFloat(formData.commission_per_unit)
      });
      toast.success('Stock lot added successfully');
      setOpen(false);
      setFormData({
        supplier_id: '',
        item_name: '',
        quantity_received: '',
        supplier_rate: '',
        selling_rate: '',
        commission_per_unit: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add stock');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="stock-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Stock Management
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Manage inventory lots from suppliers
          </p>
        </div>
        {(user.role === 'Owner' || user.role === 'Manager') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-stock-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Add Stock
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle>Add New Stock Lot</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Supplier</Label>
                  <select
                    data-testid="stock-supplier-select"
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                    className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Item Name</Label>
                  <Input
                    data-testid="stock-item-input"
                    value={formData.item_name}
                    onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Quantity (kg)</Label>
                    <Input
                      data-testid="stock-quantity-input"
                      type="number"
                      step="0.01"
                      value={formData.quantity_received}
                      onChange={(e) => setFormData({ ...formData, quantity_received: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Supplier Rate (₹)</Label>
                    <Input
                      data-testid="stock-supplier-rate-input"
                      type="number"
                      step="0.01"
                      value={formData.supplier_rate}
                      onChange={(e) => setFormData({ ...formData, supplier_rate: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Selling Rate (₹)</Label>
                    <Input
                      data-testid="stock-selling-rate-input"
                      type="number"
                      step="0.01"
                      value={formData.selling_rate}
                      onChange={(e) => setFormData({ ...formData, selling_rate: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Commission (₹)</Label>
                    <Input
                      data-testid="stock-commission-input"
                      type="number"
                      step="0.01"
                      value={formData.commission_per_unit}
                      onChange={(e) => setFormData({ ...formData, commission_per_unit: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" data-testid="stock-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Add Stock Lot
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {stockLots.length === 0 ? (
          <Card className="p-8 text-center">
            <Package className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No stock lots available</p>
          </Card>
        ) : (
          stockLots.map((lot) => (
            <Card key={lot.id} data-testid={`stock-lot-${lot.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Item</p>
                  <p className="font-medium text-stone-900">{lot.item_name}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Supplier</p>
                  <p className="text-stone-700">{lot.supplier_name}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Remaining</p>
                  <p className="font-mono font-medium text-emerald-600">{lot.quantity_remaining} kg</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Supplier Rate</p>
                  <p className="font-mono text-stone-700">₹{lot.supplier_rate}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Selling Rate</p>
                  <p className="font-mono text-stone-700">₹{lot.selling_rate}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Commission</p>
                  <p className="font-mono text-orange-600">₹{lot.commission_per_unit}</p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}