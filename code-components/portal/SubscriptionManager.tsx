import React, { useState } from 'react';
import { useAuthStore } from '../shared/auth-store';

interface SubscriptionManagerProps {
  membershipId?: string;
  onClose?: () => void;
}

type CancellationStep = 'confirm' | 'reason' | 'offer' | 'final';

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.log('[SubscriptionManager]', ...args),
  error: (...args: any[]) => console.error('[SubscriptionManager]', ...args)
};

export default function SubscriptionManager({ membershipId, onClose }: SubscriptionManagerProps) {
  const [step, setStep] = useState<CancellationStep>('confirm');
  const [reason, setReason] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { accessToken } = useAuthStore();

  const cancellationReasons = [
    { value: 'too_expensive', label: 'Too expensive' },
    { value: 'not_using', label: 'Not using it enough' },
    { value: 'missing_features', label: 'Missing features I need' },
    { value: 'alternative', label: 'Found a better alternative' },
    { value: 'break', label: 'Just taking a break' },
    { value: 'other', label: 'Other' }
  ];

  const handleContinue = () => {
    if (step === 'confirm') {
      setStep('reason');
    } else if (step === 'reason' && reason) {
      setStep('offer');
    } else if (step === 'offer') {
      setStep('final');
    }
  };

  const handleBack = () => {
    if (step === 'reason') {
      setStep('confirm');
    } else if (step === 'offer') {
      setStep('reason');
    } else if (step === 'final') {
      setStep('offer');
    }
  };

  const handleCancelSubscription = async () => {
    setIsProcessing(true);
    try {
      await fetch('/api/portal/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
        body: JSON.stringify({
          membershipId,
          reason: reason === 'other' ? customReason : reason,
          acceptedRetentionOffer: false
        })
      });
      if (onClose) onClose();
    } catch (err) {
      logger.error('Error cancelling subscription:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-md bg-[#1a1a1a] rounded-2xl p-6 shadow-2xl">
        {/* Step 1: Confirm */}
        {step === 'confirm' && (
          <div className="text-center">
            <div className="text-5xl mb-4">😢</div>
            <h2 className="text-2xl font-bold text-white mb-2">We're sad to see you go</h2>
            <p className="text-gray-400 mb-8">Are you sure you want to cancel your subscription?</p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 font-semibold border border-gray-700 rounded-xl hover:bg-gray-800 transition-colors text-gray-300"
              >
                Keep My Plan
              </button>
              <button
                onClick={handleContinue}
                className="flex-1 py-3 font-semibold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
              >
                Continue Cancelling
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Reason */}
        {step === 'reason' && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-6">Why are you cancelling?</h2>
            <div className="space-y-3 mb-6">
              {cancellationReasons.map((r) => (
                <label
                  key={r.value}
                  className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${reason === r.value ? 'border-purple-500 bg-purple-900/20' : 'border-gray-800 hover:border-gray-700'}`}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span className="text-gray-300">{r.label}</span>
                </label>
              ))}
              {reason === 'other' && (
                <textarea
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Tell us more..."
                  className="w-full p-4 mt-2 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500"
                />
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex-1 py-3 font-semibold border border-gray-700 rounded-xl hover:bg-gray-800 transition-colors text-gray-300"
              >
                Back
              </button>
              <button
                onClick={handleContinue}
                disabled={!reason || (reason === 'other' && !customReason)}
                className="flex-1 py-3 font-semibold bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Retention Offer */}
        {step === 'offer' && (
          <div className="text-center">
            <div className="text-5xl mb-4">🎁</div>
            <h2 className="text-2xl font-bold text-white mb-2">Before you go…</h2>
            <p className="text-gray-400 mb-6">Here's 50% off your next month!</p>
            <div className="p-6 mb-8 bg-purple-900/20 border border-purple-800 rounded-xl">
              <p className="text-xl font-bold text-purple-300">50% OFF</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleContinue}
                className="flex-1 py-3 font-semibold bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
              >
                Accept Offer
              </button>
              <button
                onClick={handleContinue}
                className="flex-1 py-3 font-semibold border border-gray-700 rounded-xl hover:bg-gray-800 transition-colors text-gray-300"
              >
                Cancel Anyway
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Final */}
        {step === 'final' && (
          <div className="text-center">
            <div className="text-5xl mb-4">⏰</div>
            <h2 className="text-2xl font-bold text-white mb-2">Almost done</h2>
            <p className="text-gray-400 mb-2">Your subscription will end on</p>
            <p className="text-xl font-bold text-purple-400 mb-6">March 15, 2025</p>
            <p className="text-gray-500 mb-8">You'll keep access until then</p>
            <button
              onClick={handleCancelSubscription}
              disabled={isProcessing}
              className="w-full py-4 font-semibold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
