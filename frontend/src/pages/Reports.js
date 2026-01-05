import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Card } from '../components/ui/card';
import { BarChart3, TrendingUp, Users, Package } from 'lucide-react';
import { toast } from 'sonner';

export default function Reports({ user }) {
  const [profitReport, setProfitReport] = useState(null);
  const [duesReport, setDuesReport] = useState([]);
  const [stockReport, setStockReport] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const [profitRes, duesRes, stockRes] = await Promise.all([
        axios.get(`${API}/reports/profit`),
        axios.get(`${API}/reports/dues`),
        axios.get(`${API}/reports/stock`)
      ]);
      setProfitReport(profitRes.data);
      setDuesReport(duesRes.data);
      setStockReport(stockRes.data);
    } catch (error) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="reports-page">
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
          Reports & Analytics
        </h1>
        <p className="text-base leading-relaxed text-stone-600">
          Comprehensive business insights
        </p>
      </div>

      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-stone-800 mb-4">Profit Overview</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card data-testid="report-sales" className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-2">Total Sales</p>
              <p className="font-mono text-2xl font-bold text-emerald-600">₹{profitReport?.total_sales?.toFixed(2) || 0}</p>
            </Card>
            <Card data-testid="report-commission" className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-2">Commission</p>
              <p className="font-mono text-2xl font-bold text-orange-600">₹{profitReport?.total_commission?.toFixed(2) || 0}</p>
            </Card>
            <Card data-testid="report-salaries" className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-2">Salaries</p>
              <p className="font-mono text-2xl font-bold text-red-600">₹{profitReport?.total_salaries?.toFixed(2) || 0}</p>
            </Card>
            <Card data-testid="report-profit" className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-2">Net Profit</p>
              <p className="font-mono text-2xl font-bold text-blue-600">₹{profitReport?.net_profit?.toFixed(2) || 0}</p>
            </Card>
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold tracking-tight text-stone-800 mb-4">Customer Dues</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {duesReport.length === 0 ? (
              <Card className="col-span-full p-8 text-center">
                <Users className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                <p className="text-stone-600">No outstanding dues</p>
              </Card>
            ) : (
              duesReport.map((customer) => (
                <Card key={customer.id} data-testid={`dues-${customer.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-stone-900 mb-2">{customer.name}</h3>
                  <p className="text-sm text-stone-600 mb-4">{customer.phone}</p>
                  <div className="pt-4 border-t border-stone-200">
                    <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Outstanding Dues</p>
                    <p className="font-mono text-xl font-bold text-orange-600">₹{customer.total_dues?.toFixed(2) || 0}</p>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold tracking-tight text-stone-800 mb-4">Stock Report</h2>
          <div className="grid grid-cols-1 gap-4">
            {stockReport.length === 0 ? (
              <Card className="p-8 text-center">
                <Package className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                <p className="text-stone-600">No stock available</p>
              </Card>
            ) : (
              stockReport.map((lot) => (
                <Card key={lot.id} data-testid={`stock-report-${lot.id}`} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Item</p>
                      <p className="font-medium text-stone-900">{lot.item_name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Supplier</p>
                      <p className="text-stone-700">{lot.supplier_name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Received</p>
                      <p className="font-mono text-stone-700">{lot.quantity_received} kg</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Remaining</p>
                      <p className={`font-mono font-medium ${
                        lot.quantity_remaining < 10 ? 'text-red-600' : 'text-emerald-600'
                      }`}>
                        {lot.quantity_remaining} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Status</p>
                      <p className={`text-sm font-medium ${
                        lot.quantity_remaining < 10 ? 'text-red-600' : 'text-emerald-600'
                      }`}>
                        {lot.quantity_remaining < 10 ? 'Low Stock' : 'Available'}
                      </p>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}