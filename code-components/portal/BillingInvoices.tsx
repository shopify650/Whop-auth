import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../shared/auth-store';

interface BillingInvoicesProps {
  accentColor?: string;
  cardColor?: string;
  borderRadius?: number;
}

interface Invoice {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed';
  pdfUrl: string;
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.log('[BillingInvoices]', ...args),
  error: (...args: any[]) => console.error('[BillingInvoices]', ...args)
};

export default function BillingInvoices({
  accentColor = '#7B61FF',
  cardColor = '#1a1a1a',
  borderRadius = 16
}: BillingInvoicesProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const { accessToken } = useAuthStore();
  const perPage = 10;

  useEffect(() => {
    if (accessToken) {
      fetchInvoices();
    }
  }, [accessToken]);

  const fetchInvoices = async () => {
    try {
      const res = await fetch(`/api/portal/invoices?page=${currentPage}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
      }
    } catch (err) {
      logger.error('Error fetching invoices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      paid: 'bg-green-900/30 text-green-400',
      pending: 'bg-yellow-900/30 text-yellow-400',
      failed: 'bg-red-900/30 text-red-400'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || colors.pending}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  };

  const handleDownload = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.click();
  };

  return (
    <section 
      className="p-6 transition-all duration-300"
      style={{ backgroundColor: cardColor, borderRadius: `${borderRadius}px` }}
    >
      <h2 className="text-xl font-bold text-white mb-4">Billing & Invoices</h2>
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-gray-800 animate-pulse"></div>
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <div className="text-4xl mb-4">🧾</div>
          <p>No invoices yet</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-400 text-sm border-b border-gray-800">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody className="text-gray-300">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="py-4">{formatDate(invoice.date)}</td>
                    <td className="py-4">{invoice.description}</td>
                    <td className="py-4 font-medium">{formatAmount(invoice.amount, invoice.currency)}</td>
                    <td className="py-4">{getStatusBadge(invoice.status)}</td>
                    <td className="py-4 text-right">
                      <button
                        onClick={() => handleDownload(invoice.pdfUrl)}
                        className="text-purple-400 hover:text-purple-300 text-sm font-medium"
                      >
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {invoices.length >= perPage && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors text-gray-300 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-4 py-2 text-gray-400">Page {currentPage}</span>
              <button
                onClick={() => setCurrentPage(p => p + 1)}
                className="px-4 py-2 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors text-gray-300"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
