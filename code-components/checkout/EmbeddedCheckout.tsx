import React, { useState, useEffect, useRef, useCallback } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'

interface EmbeddedCheckoutProps {
  planId: string
  triggerText?: string
  triggerStyle?: 'button' | 'link' | 'custom'
  triggerColor?: string
  triggerBorderRadius?: number
  modalPosition?: 'center' | 'bottom-sheet' | 'right-panel'
  backdropColor?: string
  showCloseButton?: boolean
  onSuccess?: string
  onCancel?: string
  children?: React.ReactNode
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[EmbeddedCheckout]', ...args),
  error: (...args: any[]) => console.error('[EmbeddedCheckout]', ...args)
}

export default function EmbeddedCheckout({
  planId,
  triggerText = 'Get Access',
  triggerStyle = 'button',
  triggerColor = '#7B61FF',
  triggerBorderRadius = 8,
  modalPosition = 'center',
  backdropColor = 'rgba(0,0,0,0.7)',
  showCloseButton = true,
  onSuccess,
  onCancel,
  children
}: EmbeddedCheckoutProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'loading' | 'checkout' | 'success' | 'error'>('loading')
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const { user, accessToken, backendUrl } = useAuthStore()

  const createSession = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setStep('loading')

    try {
      const res = await fetch(`${backendUrl}/api/checkout/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId,
          userId: user?.userId,
          returnUrl: onSuccess || window.location.href,
          cancelUrl: onCancel || window.location.href
        })
      })

      if (!res.ok) throw new Error('Failed to create checkout session')

      const data = await res.json()
      setCheckoutUrl(data.checkoutUrl)
      setStep('checkout')
    } catch (err) {
      logger.error('Error creating checkout session:', err)
      setError('Something went wrong. Please try again.')
      setStep('error')
    } finally {
      setIsLoading(false)
    }
  }, [planId, user?.userId, onSuccess, onCancel, backendUrl])

  const handleMessage = useCallback((event: MessageEvent) => {
    if (event.data.type === 'whop:checkout:success') {
      setStep('success')
      setTimeout(() => {
        if (onSuccess) {
          window.location.href = onSuccess
        }
      }, 2000)
    } else if (event.data.type === 'whop:checkout:cancel') {
      handleClose()
    } else if (event.data.type === 'whop:checkout:error') {
      setError('Checkout failed. Please try again.')
      setStep('error')
    }
  }, [onSuccess])

  useEffect(() => {
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [handleMessage])

  useEffect(() => {
    if (isOpen) {
      createSession()
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
      setStep('loading')
      setCheckoutUrl(null)
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen, createSession])

  const handleClose = () => {
    setIsOpen(false)
    if (onCancel && step !== 'success') {
      window.location.href = onCancel
    }
  }

  const renderTrigger = () => {
    if (triggerStyle === 'custom' && children) {
      return <div onClick={() => setIsOpen(true)}>{children}</div>
    }

    if (triggerStyle === 'link') {
      return (
        <button 
          onClick={() => setIsOpen(true)}
          className="text-purple-600 hover:text-purple-700 font-medium underline"
          style={{ color: triggerColor }}
        >
          {triggerText}
        </button>
      )
    }

    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90"
        style={{ backgroundColor: triggerColor, borderRadius: `${triggerBorderRadius}px` }}
      >
        {triggerText}
      </button>
    )
  }

  const getModalClasses = () => {
    switch (modalPosition) {
      case 'bottom-sheet':
        return 'fixed bottom-0 left-0 right-0 max-h-[90vh] rounded-t-3xl'
      case 'right-panel':
        return 'fixed top-0 right-0 h-full w-full max-w-lg'
      default:
        return 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl max-h-[90vh] rounded-2xl'
    }
  }

  return (
    <>
      {renderTrigger()}
      
      {isOpen && (
        <div className="fixed inset-0 z-[9999]">
          <div 
            className="absolute inset-0"
            style={{ backgroundColor: backdropColor, backdropFilter: 'blur(4px)' }}
            onClick={handleClose}
          />
          
          <div className={`${getModalClasses()} bg-white shadow-2xl overflow-hidden transition-all duration-300`}>
            {showCloseButton && (
              <button 
                onClick={handleClose}
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}

            {step === 'loading' && (
              <div className="flex items-center justify-center h-96">
                <div className="w-12 h-12 border-4 border-gray-200 border-t-purple-600 rounded-full animate-spin" />
              </div>
            )}

            {step === 'checkout' && checkoutUrl && (
              <iframe
                ref={iframeRef}
                src={checkoutUrl}
                className="w-full h-[90vh] border-0"
                allow="payment; autoplay"
                title="Checkout"
              />
            )}

            {step === 'success' && (
              <div className="flex flex-col items-center justify-center h-96 p-8">
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Purchase Successful!</h2>
                <p className="text-gray-600">Redirecting you now...</p>
              </div>
            )}

            {step === 'error' && (
              <div className="flex flex-col items-center justify-center h-96 p-8">
                <div className="text-6xl mb-4">⚠️</div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Oops!</h2>
                <p className="text-gray-600 mb-4">{error}</p>
                <button 
                  onClick={() => setStep('loading')}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

addPropertyControls(EmbeddedCheckout, {
  planId: {
    type: ControlType.String,
    title: 'Plan ID',
    placeholder: 'plan_abc123'
  },
  triggerText: {
    type: ControlType.String,
    title: 'Trigger Text',
    defaultValue: 'Get Access'
  },
  triggerStyle: {
    type: ControlType.Enum,
    title: 'Trigger Style',
    defaultValue: 'button',
    options: ['button', 'link', 'custom']
  },
  triggerColor: {
    type: ControlType.Color,
    title: 'Trigger Color',
    defaultValue: '#7B61FF'
  },
  triggerBorderRadius: {
    type: ControlType.Number,
    title: 'Border Radius',
    defaultValue: 8,
    min: 0,
    max: 50
  },
  modalPosition: {
    type: ControlType.Enum,
    title: 'Modal Position',
    defaultValue: 'center',
    options: ['center', 'bottom-sheet', 'right-panel']
  },
  backdropColor: {
    type: ControlType.Color,
    title: 'Backdrop Color',
    defaultValue: 'rgba(0,0,0,0.7)'
  },
  showCloseButton: {
    type: ControlType.Boolean,
    title: 'Show Close Button',
    defaultValue: true
  },
  onSuccess: {
    type: ControlType.String,
    title: 'Success URL',
    placeholder: '/dashboard'
  },
  onCancel: {
    type: ControlType.String,
    title: 'Cancel URL',
    placeholder: '/pricing'
  }
})
