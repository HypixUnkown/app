import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Truck, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function Suppliers({ user }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(`${API}/suppliers`);
      setSuppliers(response.data);
    } catch (error) {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/suppliers`, formData);
      toast.success('Supplier added successfully');
      setOpen(false);
      setFormData({ name: '', phone: '', address: '' });
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add supplier');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="suppliers-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Suppliers
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Manage your supplier network
          </p>
        </div>
        {(user.role === 'Owner' || user.role === 'Manager') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-supplier-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Add Supplier
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle>Add New Supplier</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    data-testid="supplier-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    data-testid="supplier-phone-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Address</Label>
                  <Input
                    data-testid="supplier-address-input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <Button type="submit" data-testid="supplier-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Add Supplier
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {suppliers.length === 0 ? (
          <Card className="col-span-full p-8 text-center">
            <Truck className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No suppliers available</p>
          </Card>
        ) : (
          suppliers.map((supplier) => (
            <Card key={supplier.id} data-testid={`supplier-${supplier.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow p-6">
              <h3 className="text-xl font-semibold text-stone-900 mb-2">{supplier.name}</h3>
              <p className="text-sm text-stone-600 mb-1">{supplier.phone}</p>
              <p className="text-sm text-stone-500 mb-4">{supplier.address}</p>
              <div className="pt-4 border-t border-stone-200">
                <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Outstanding Balance</p>
                <p className="font-mono text-lg font-bold text-emerald-600">₹{supplier.outstanding_balance?.toFixed(2) || 0}</p>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}