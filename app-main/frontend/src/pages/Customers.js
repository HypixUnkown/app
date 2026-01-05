import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Users, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function Customers({ user }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(`${API}/customers`);
      setCustomers(response.data);
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/customers`, formData);
      toast.success('Customer added successfully');
      setOpen(false);
      setFormData({ name: '', phone: '', address: '' });
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add customer');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="customers-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Customers
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Manage your customer base
          </p>
        </div>
        {(user.role === 'Owner' || user.role === 'Manager') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-customer-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    data-testid="customer-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    data-testid="customer-phone-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Address</Label>
                  <Input
                    data-testid="customer-address-input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <Button type="submit" data-testid="customer-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Add Customer
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {customers.length === 0 ? (
          <Card className="col-span-full p-8 text-center">
            <Users className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No customers available</p>
          </Card>
        ) : (
          customers.map((customer) => (
            <Card key={customer.id} data-testid={`customer-${customer.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow p-6">
              <h3 className="text-xl font-semibold text-stone-900 mb-2">{customer.name}</h3>
              <p className="text-sm text-stone-600 mb-1">{customer.phone}</p>
              <p className="text-sm text-stone-500 mb-4">{customer.address}</p>
              <div className="pt-4 border-t border-stone-200">
                <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Total Dues</p>
                <p className="font-mono text-lg font-bold text-orange-600">₹{customer.total_dues?.toFixed(2) || 0}</p>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}