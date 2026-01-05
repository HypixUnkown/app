import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Wallet, Plus, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function Salaries({ user }) {
  const [salaries, setSalaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    user_id: '',
    amount: '',
    month: ''
  });

  useEffect(() => {
    fetchSalaries();
    const currentDate = new Date();
    const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
    setFormData(prev => ({ ...prev, month: currentMonth }));
  }, []);

  const fetchSalaries = async () => {
    try {
      const response = await axios.get(`${API}/salaries`);
      setSalaries(response.data);
    } catch (error) {
      toast.error('Failed to load salaries');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/salaries`, {
        ...formData,
        amount: parseFloat(formData.amount)
      });
      toast.success('Salary added successfully');
      setOpen(false);
      setFormData({
        user_id: '',
        amount: '',
        month: formData.month
      });
      fetchSalaries();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add salary');
    }
  };

  const approveSalary = async (salaryId) => {
    try {
      await axios.patch(`${API}/salaries/${salaryId}/approve`);
      toast.success('Salary approved');
      fetchSalaries();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to approve salary');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="salaries-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
            Salary Management
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Track and manage employee salaries
          </p>
        </div>
        {user.role === 'Owner' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-salary-button" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 py-2.5 font-medium shadow-sm transition-all active:scale-95">
                <Plus className="w-4 h-4 mr-2" /> Add Salary
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white">
              <DialogHeader>
                <DialogTitle>Add Salary Entry</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>User ID</Label>
                  <Input
                    data-testid="salary-user-id-input"
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    placeholder="Enter user ID"
                    required
                  />
                </div>
                <div>
                  <Label>Amount (₹)</Label>
                  <Input
                    data-testid="salary-amount-input"
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Month</Label>
                  <Input
                    data-testid="salary-month-input"
                    type="month"
                    value={formData.month}
                    onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" data-testid="salary-submit-button" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full">
                  Add Salary
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {salaries.length === 0 ? (
          <Card className="p-8 text-center">
            <Wallet className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No salary records available</p>
          </Card>
        ) : (
          salaries.map((salary) => (
            <Card key={salary.id} data-testid={`salary-${salary.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-stone-900 mb-2">{salary.user_name}</h3>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      salary.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                      salary.status === 'Paid' ? 'bg-blue-100 text-blue-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {salary.status}
                    </span>
                    <span className="text-sm text-stone-500">{salary.month}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl font-bold text-emerald-600">₹{salary.amount.toFixed(2)}</p>
                  {user.role === 'Owner' && salary.status === 'Pending' && (
                    <Button
                      data-testid={`approve-salary-${salary.id}`}
                      onClick={() => approveSalary(salary.id)}
                      className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-4 py-1 text-sm"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" /> Approve
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}