import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { DollarSign, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function Transactions({ user }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: 'Income',
    category: 'Customer Payment',
    amount: '',
    payment_mode: 'Cash',
    description: '',
    linked_to: ''
  });

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API}/transactions`);
      setTransactions(response.data);
    } catch (error) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/transactions`, {
        ...formData,
        amount: parseFloat(formData.amount)
      });
      toast.success('Transaction added successfully');
      setOpen(false);
      setFormData({
        type: 'Income',
        category: 'Customer Payment',
        amount: '',
        payment_mode: 'Cash',
        description: '',
        linked_to: ''
      });
      fetchTransactions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add transaction');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="transactions-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Cash & Transactions
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Track all money movement
          </p>
        </div>
        {(user.role === 'Owner' || user.role === 'Manager') && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-transaction-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Add Transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle>Add New Transaction</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type</Label>
                    <select
                      data-testid="transaction-type-select"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Income">Income</option>
                      <option value="Expense">Expense</option>
                    </select>
                  </div>
                  <div>
                    <Label>Category</Label>
                    <select
                      data-testid="transaction-category-select"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Customer Payment">Customer Payment</option>
                      <option value="Supplier Payment">Supplier Payment</option>
                      <option value="Salary">Salary</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label>Amount (₹)</Label>
                  <Input
                    data-testid="transaction-amount-input"
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Payment Mode</Label>
                  <select
                    data-testid="transaction-mode-select"
                    value={formData.payment_mode}
                    onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
                    className="w-full h-11 rounded-lg border-stone-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <Label>Description</Label>
                  <Input
                    data-testid="transaction-description-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" data-testid="transaction-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Add Transaction
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {transactions.length === 0 ? (
          <Card className="p-8 text-center">
            <DollarSign className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No transactions available</p>
          </Card>
        ) : (
          transactions.map((txn) => (
            <Card key={txn.id} data-testid={`transaction-${txn.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      txn.type === 'Income' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {txn.type}
                    </span>
                    <span className="text-xs font-medium uppercase tracking-wider text-stone-500">{txn.category}</span>
                  </div>
                  <p className="text-stone-900 font-medium mb-1">{txn.description}</p>
                  <p className="text-sm text-stone-500">{new Date(txn.created_at).toLocaleDateString()} • {txn.payment_mode}</p>
                </div>
                <p className={`font-mono text-2xl font-bold ${
                  txn.type === 'Income' ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {txn.type === 'Income' ? '+' : '-'}₹{txn.amount.toFixed(2)}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}