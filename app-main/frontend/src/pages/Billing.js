import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Billing({ user }) {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [stockLots, setStockLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    customer_id: '',
    items: [],
    paid_amount: 0,
    payment_mode: 'Cash'
  });
  const [currentItem, setCurrentItem] = useState({
    stock_lot_id: '',
    quantity: '',
    rate: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [invoicesRes, customersRes, stockRes] = await Promise.all([
        axios.get(`${API}/invoices`),
        axios.get(`${API}/customers`),
        axios.get(`${API}/stock`)
      ]);
      setInvoices(invoicesRes.data);
      setCustomers(customersRes.data);
      setStockLots(stockRes.data.filter(s => s.quantity_remaining > 0));
    } catch (error) {
      toast.error('Failed to load billing data');
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    if (!currentItem.stock_lot_id || !currentItem.quantity || !currentItem.rate) {
      toast.error('Please fill all item fields');
      return;
    }

    const selectedLot = stockLots.find(l => l.id === currentItem.stock_lot_id);
    const amount = parseFloat(currentItem.quantity) * parseFloat(currentItem.rate);

    setFormData({
      ...formData,
      items: [...formData.items, {
        stock_lot_id: currentItem.stock_lot_id,
        item_name: selectedLot.item_name,
        quantity: parseFloat(currentItem.quantity),
        rate: parseFloat(currentItem.rate),
        amount
      }]
    });

    setCurrentItem({ stock_lot_id: '', quantity: '', rate: '' });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    try {
      await axios.post(`${API}/invoices`, formData);
      toast.success('Invoice created successfully');
      setOpen(false);
      setFormData({
        customer_id: '',
        items: [],
        paid_amount: 0,
        payment_mode: 'Cash'
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create invoice');
    }
  };

  const totalAmount = formData.items.reduce((sum, item) => sum + item.amount, 0);

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="billing-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Billing & Invoices
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Create and manage customer invoices
          </p>
        </div>
        {(user.role === 'Owner' || user.role === 'Manager') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="create-invoice-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Create Invoice
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Invoice</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Customer</Label>
                  <select
                    data-testid="invoice-customer-select"
                    value={formData.customer_id}
                    onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                    className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="border border-stone-200 rounded-lg p-4">
                  <h3 className="font-semibold mb-3">Add Items</h3>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <div>
                      <Label>Item</Label>
                      <select
                        data-testid="invoice-item-select"
                        value={currentItem.stock_lot_id}
                        onChange={(e) => {
                          const lot = stockLots.find(l => l.id === e.target.value);
                          setCurrentItem({ ...currentItem, stock_lot_id: e.target.value, rate: lot?.selling_rate || '' });
                        }}
                        className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Select Item</option>
                        {stockLots.map(l => (
                          <option key={l.id} value={l.id}>{l.item_name} ({l.quantity_remaining} kg)</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>Quantity</Label>
                      <Input
                        data-testid="invoice-item-quantity-input"
                        type="number"
                        step="0.01"
                        value={currentItem.quantity}
                        onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Rate (₹)</Label>
                      <Input
                        data-testid="invoice-item-rate-input"
                        type="number"
                        step="0.01"
                        value={currentItem.rate}
                        onChange={(e) => setCurrentItem({ ...currentItem, rate: e.target.value })}
                      />
                    </div>
                  </div>
                  <Button type="button" data-testid="add-item-button" onClick={addItem} className="w-full bg-stone-100 text-stone-700 hover:bg-stone-200 rounded-lg">
                    Add Item
                  </Button>

                  {formData.items.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {formData.items.map((item, index) => (
                        <div key={index} className="flex items-center justify-between bg-stone-50 p-3 rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium">{item.item_name}</p>
                            <p className="text-sm text-stone-600">{item.quantity} kg × ₹{item.rate} = ₹{item.amount.toFixed(2)}</p>
                          </div>
                          <Button type="button" onClick={() => removeItem(index)} className="bg-red-50 text-red-600 hover:bg-red-100 p-2 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Total Amount</Label>
                    <Input
                      data-testid="invoice-total-display"
                      value={`₹${totalAmount.toFixed(2)}`}
                      readOnly
                      className="bg-stone-50"
                    />
                  </div>
                  <div>
                    <Label>Paid Amount (₹)</Label>
                    <Input
                      data-testid="invoice-paid-input"
                      type="number"
                      step="0.01"
                      value={formData.paid_amount}
                      onChange={(e) => setFormData({ ...formData, paid_amount: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Payment Mode</Label>
                  <select
                    data-testid="invoice-payment-mode-select"
                    value={formData.payment_mode}
                    onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
                    className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                </div>

                <Button type="submit" data-testid="invoice-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Create Invoice
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {invoices.length === 0 ? (
          <Card className="p-8 text-center">
            <FileText className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No invoices available</p>
          </Card>
        ) : (
          invoices.map((invoice) => (
            <Card key={invoice.id} data-testid={`invoice-${invoice.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold text-stone-900">{invoice.customer_name}</h3>
                  <p className="text-sm text-stone-500">{new Date(invoice.created_at).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Total</p>
                  <p className="font-mono text-2xl font-bold text-emerald-600">₹{invoice.total_amount.toFixed(2)}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-stone-200">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Paid</p>
                  <p className="font-mono text-stone-700">₹{invoice.paid_amount.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Due</p>
                  <p className="font-mono text-orange-600">₹{invoice.due_amount.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Payment</p>
                  <p className="text-stone-700">{invoice.payment_mode}</p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}