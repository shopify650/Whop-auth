import React, { useState, useEffect } from 'react';
import { addPropertyControls, ControlType } from 'framer';
import { useAuthStore } from '../shared/auth-store';
import SubscriptionManager from './SubscriptionManager';
import DigitalDownloads from './DigitalDownloads';
import BillingInvoices from './BillingInvoices';

interface CustomerPortalProps {
  accentColor?: string;
  backgroundColor?: string;
  cardColor?: string;
  borderRadius?: number;
  showDownloads?: boolean;
  showInvoices?: boolean;
  showMemberships?: boolean;
  layout?: 'stacked' | 'grid' | 'sidebar';
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.log('[CustomerPortal]', ...args),
  error: (...args: any[]) => console.error('[CustomerPortal]', ...args)
};

export default function CustomerPortal({
  accentColor = '#7B61FF',
  backgroundColor = '#0f0f0f',
  cardColor = '#1a1a1a',
  borderRadius = 16,
  showDownloads = true,
  showInvoices = true,
  showMemberships = true,
  layout = 'stacked'
}: CustomerPortalProps) {
  const { user, accessToken } = useAuthStore();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (accessToken) {
      fetchSubscriptions();
    }
  }, [accessToken]);

  const fetchSubscriptions = async () => {
    try {
      const res = await fetch('/api/portal/subscriptions', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSubscriptions(data.subscriptions || []);
      }
    } catch (err) {
      logger.error('Error fetching subscriptions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor }}>
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold text-white mb-2">Sign in to access your portal</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-12" style={{ backgroundColor }}>
      <div className="max-w-6xl mx-auto">
        {/* Profile Header */}
        <div 
          className="p-8 mb-8 transition-all duration-300"
          style={{ backgroundColor: cardColor, borderRadius: `${borderRadius}px` }}
        >
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div 
              className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden ring-4"
              style={{ borderColor: accentColor }}
            >
              {user.avatar ? (
                <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="text-3xl font-bold text-white">{user.username?.charAt(0)?.toUpperCase()}</div>
              )}
            </div>
            <div className="text-center md:text-left flex-1">
              <h1 className="text-3xl font-bold text-white">{user.username || user.email}</h1>
              <p className="text-gray-400">{user.email}</p>
              <p className="text-sm text-gray-500 mt-1">Member since {formatDate(new Date().toISOString())}</p>
            </div>
            <a
              href="https://whop.com/settings"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2 font-semibold text-white rounded-lg transition-opacity hover:opacity-90"
              style={{ backgroundColor: accentColor, borderRadius: `${borderRadius}px` }}
            >
              Edit Profile
            </a>
          </div>
        </div>

        {/* Main Content Sections */}
        <div className={`space-y-6 ${layout === 'grid' ? 'grid md:grid-cols-2 gap-6 space-y-0' : ''}`}>
          {/* Active Memberships */}
          {showMemberships && (
            <section 
              className="p-6 transition-all duration-300"
              style={{ backgroundColor: cardColor, borderRadius: `${borderRadius}px` }}
            >
              <h2 className="text-xl font-bold text-white mb-4">Active Memberships</h2>
              {isLoading ? (
                <div className="space-y-4">
                  <div className="h-32 rounded-lg bg-gray-800 animate-pulse"></div>
                  <div className="h-32 rounded-lg bg-gray-800 animate-pulse"></div>
                </div>
              ) : subscriptions.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-4xl mb-4">📦</div>
                  <p>No active memberships</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {subscriptions.map((sub) => (
                    <div 
                      key={sub.id}
                      className="p-5 border border-gray-800 rounded-xl hover:translate-y-[-2px] hover:shadow-lg transition-all duration-300"
                      style={{ borderRadius: `${Math.max(borderRadius - 4, 4)}px` }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-semibold text-white">{sub.plan?.name || 'Subscription'}</h3>
                          <p className="text-gray-400">${sub.plan?.price?.toFixed(2)}/{sub.plan?.interval || 'month'}</p>
                        </div>
                        <div className={`flex items-center gap-2 text-sm font-medium ${sub.status === 'active' ? 'text-green-400' : 'text-yellow-400'}`}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.status === 'active' ? '#22c55e' : '#eab308' }}></span>
                          {sub.status}
                        </div>
                      </div>
                      {sub.expires_at && (
                        <p className="text-sm text-gray-500 mb-4">
                          Renews: {formatDate(sub.expires_at)}
                        </p>
                      )}
                      <div className="flex gap-3">
                        <button
                          className="px-4 py-2 text-sm font-medium border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors text-gray-300"
                          style={{ borderRadius: `${Math.max(borderRadius - 8, 4)}px` }}
                        >
                          Manage
                        </button>
                        <button
                          className="px-4 py-2 text-sm font-medium border border-red-900 rounded-lg hover:bg-red-950 transition-colors text-red-400"
                          style={{ borderRadius: `${Math.max(borderRadius - 8, 4)}px` }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Digital Downloads */}
          {showDownloads && <DigitalDownloads accentColor={accentColor} cardColor={cardColor} borderRadius={borderRadius} />}

          {/* Billing & Invoices */}
          {showInvoices && <BillingInvoices accentColor={accentColor} cardColor={cardColor} borderRadius={borderRadius} />}

          {/* Account Actions */}
          <section 
            className="p-6 transition-all duration-300"
            style={{ backgroundColor: cardColor, borderRadius: `${borderRadius}px`, gridColumn: layout === 'grid' ? '1 / -1' : 'auto' }}
          >
            <h2 className="text-xl font-bold text-white mb-4">Account Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <a
                href="https://whop.com/billing"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors"
                style={{ borderRadius: `${Math.max(borderRadius - 4, 4)}px` }}
              >
                <span className="text-xl">💳</span>
                <div>
                  <p className="font-medium text-white">Update Payment Method</p>
                  <p className="text-sm text-gray-400">Change your billing details</p>
                </div>
              </a>
              <button className="flex items-center gap-3 p-4 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors text-left" style={{ borderRadius: `${Math.max(borderRadius - 4, 4)}px` }}>
                <span className="text-xl">📥</span>
                <div>
                  <p className="font-medium text-white">Download My Data</p>
                  <p className="text-sm text-gray-400">Export your account data</p>
                </div>
              </button>
              <button className="flex items-center gap-3 p-4 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors text-left" style={{ borderRadius: `${Math.max(borderRadius - 4, 4)}px` }}>
                <span className="text-xl">⏸️</span>
                <div>
                  <p className="font-medium text-white">Cancel All Subscriptions</p>
                  <p className="text-sm text-gray-400">End all your memberships</p>
                </div>
              </button>
              <button className="flex items-center gap-3 p-4 border border-red-900 rounded-xl hover:bg-red-950 transition-colors text-left" style={{ borderRadius: `${Math.max(borderRadius - 4, 4)}px` }}>
                <span className="text-xl">🗑️</span>
                <div>
                  <p className="font-medium text-red-400">Delete Account</p>
                  <p className="text-sm text-red-300/70">Permanently remove your data</p>
                </div>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

addPropertyControls(CustomerPortal, {
  accentColor: { type: ControlType.Color, title: 'Accent Color', defaultValue: '#7B61FF' },
  backgroundColor: { type: ControlType.Color, title: 'Background', defaultValue: '#0f0f0f' },
  cardColor: { type: ControlType.Color, title: 'Cards', defaultValue: '#1a1a1a' },
  borderRadius: { type: ControlType.Number, title: 'Border Radius', defaultValue: 16, min: 0, max: 50 },
  showDownloads: { type: ControlType.Boolean, title: 'Downloads', defaultValue: true },
  showInvoices: { type: ControlType.Boolean, title: 'Invoices', defaultValue: true },
  showMemberships: { type: ControlType.Boolean, title: 'Memberships', defaultValue: true },
  layout: { type: ControlType.Enum, title: 'Layout', defaultValue: 'stacked', options: ['stacked', 'grid', 'sidebar'] }
});
