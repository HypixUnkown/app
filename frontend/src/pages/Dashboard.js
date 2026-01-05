import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Card } from '../components/ui/card';
import { Users, Package, TrendingUp, AlertCircle, DollarSign } from 'lucide-react';
import { toast } from 'sonner';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  const statCards = [
    {
      title: 'Total Customers',
      value: stats?.total_customers || 0,
      icon: Users,
      color: 'emerald',
      testId: 'stat-customers'
    },
    {
      title: 'Total Suppliers',
      value: stats?.total_suppliers || 0,
      icon: Package,
      color: 'orange',
      testId: 'stat-suppliers'
    },
    {
      title: 'Low Stock Items',
      value: stats?.low_stock_items || 0,
      icon: AlertCircle,
      color: 'red',
      testId: 'stat-low-stock'
    },
    {
      title: 'Total Sales',
      value: `₹${stats?.total_sales?.toFixed(2) || 0}`,
      icon: TrendingUp,
      color: 'blue',
      testId: 'stat-sales'
    },
    {
      title: 'Total Dues',
      value: `₹${stats?.total_dues?.toFixed(2) || 0}`,
      icon: DollarSign,
      color: 'yellow',
      testId: 'stat-dues'
    }
  ];

  return (
    <div className="p-6 md:p-8" data-testid="dashboard-page">
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
          Welcome, {user.name}
        </h1>
        <p className="text-base leading-relaxed text-stone-600">
          Here's what's happening with your vegetable business today.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card
              key={index}
              data-testid={stat.testId}
              className="bg-white rounded-xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow duration-200 p-6"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-2">
                    {stat.title}
                  </p>
                  <p className="font-mono text-2xl font-bold text-stone-900">
                    {stat.value}
                  </p>
                </div>
                <div className={`bg-${stat.color}-100 p-2 rounded-lg`}>
                  <Icon className={`w-5 h-5 text-${stat.color}-600`} strokeWidth={1.5} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
          <h3 className="text-2xl font-semibold text-stone-800 mb-4">Recent Activity</h3>
          <p className="text-stone-600">No recent activity to display.</p>
        </Card>

        <Card className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
          <h3 className="text-2xl font-semibold text-stone-800 mb-4">Quick Actions</h3>
          <div className="space-y-2">
            <button className="w-full text-left px-4 py-3 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-all">
              Add New Stock
            </button>
            <button className="w-full text-left px-4 py-3 bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 transition-all">
              Create Invoice
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}