import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Bell, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function Notifications({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API}/notifications`);
      setNotifications(response.data);
    } catch (error) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.patch(`${API}/notifications/${notificationId}/read`);
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, is_read: true } : n
      ));
      toast.success('Notification marked as read');
    } catch (error) {
      toast.error('Failed to mark notification as read');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96">Loading...</div>;
  }

  return (
    <div className="p-6 md:p-8" data-testid="notifications-page">
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-stone-900 mb-2">
          Notifications
        </h1>
        <p className="text-base leading-relaxed text-stone-600">
          Stay updated with important alerts
        </p>
      </div>

      <div className="space-y-4">
        {notifications.length === 0 ? (
          <Card className="p-8 text-center">
            <Bell className="w-12 h-12 text-stone-300 mx-auto mb-4" />
            <p className="text-stone-600">No notifications available</p>
          </Card>
        ) : (
          notifications.map((notification) => (
            <Card
              key={notification.id}
              data-testid={`notification-${notification.id}`}
              className={`bg-white rounded-xl border shadow-sm p-6 ${
                notification.is_read ? 'border-stone-200' : 'border-emerald-200 bg-emerald-50/30'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-stone-900">{notification.title}</h3>
                    {!notification.is_read && (
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-stone-700 mb-2">{notification.message}</p>
                  <p className="text-sm text-stone-500">
                    {new Date(notification.created_at).toLocaleDateString()} at {new Date(notification.created_at).toLocaleTimeString()}
                  </p>
                </div>
                {!notification.is_read && (
                  <Button
                    data-testid={`mark-read-${notification.id}`}
                    onClick={() => markAsRead(notification.id)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-4 py-2"
                  >
                    <Check className="w-4 h-4 mr-2" /> Mark as Read
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}