import React, { useState } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Leaf, Phone, User } from 'lucide-react';
import { toast } from 'sonner';

export default function Login({ onLogin }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, {
        identifier,
        password
      });

      onLogin(response.data.token, response.data.user);
      toast.success('Login successful!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 relative overflow-hidden">
      <div 
        className="absolute inset-0 z-0 opacity-10"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1606836484371-483e90c5d19a?crop=entropy&cs=srgb&fm=jpg&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      
      <Card className="w-full max-w-md mx-4 p-8 bg-white/80 backdrop-blur-xl border border-stone-200 shadow-xl z-10" data-testid="login-card">
        <div className="flex items-center justify-center mb-8">
          <div className="bg-emerald-100 p-3 rounded-full">
            <Leaf className="w-8 h-8 text-emerald-600" strokeWidth={2} />
          </div>
          <h1 className="text-3xl font-bold ml-3 text-stone-900">Veggie Handler</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="identifier" className="text-sm font-medium text-stone-700 mb-2 block">
              Phone or Username
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 w-5 h-5 text-stone-400" strokeWidth={1.5} />
              <Input
                id="identifier"
                data-testid="login-identifier-input"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="pl-10 h-11 rounded-lg border-stone-200 bg-white focus-visible:ring-emerald-500"
                placeholder="Enter phone or username"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password" className="text-sm font-medium text-stone-700 mb-2 block">
              Password
            </Label>
            <Input
              id="password"
              data-testid="login-password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-lg border-stone-200 bg-white focus-visible:ring-emerald-500"
              placeholder="Enter password"
              required
            />
          </div>

          <Button
            type="submit"
            data-testid="login-submit-button"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-3 font-medium shadow-sm transition-all active:scale-95 h-12"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-center text-sm text-stone-500 mt-6">
          Demo: admin / admin123
        </p>
      </Card>
    </div>
  );
}