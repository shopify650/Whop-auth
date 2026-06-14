import React, { useState, useEffect, useRef } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import { decodeJWT, isTokenExpired, secureRetrieve } from '../shared/token-manager'

interface GatedSectionProps {
  productId: string
  redirectTo?: string
  blurPreview?: boolean
  blurAmount?: number
  showUpgradePrompt?: boolean
  upgradePromptText?: string
  upgradeButtonText?: string
  upgradeButtonUrl?: string
  children: React.ReactNode
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[GatedSection]', ...args),
  error: (...args: any[]) => console.error('[GatedSection]', ...args)
}

export default function GatedSection({
  productId,
  redirectTo = '/pricing',
  blurPreview = true,
  blurAmount = 8,
  showUpgradePrompt = true,
  upgradePromptText = 'Unlock this content',
  upgradeButtonText = 'Upgrade Now',
  upgradeButtonUrl,
  children
}: GatedSectionProps) {
  const [state, setState] = useState<'loading' | 'no_auth' | 'has_access' | 'error'>('loading')
  const { hasProductAccess, accessToken } = useAuthStore()

  useEffect(() => {
    const checkAccess = async () => {
      try {
        if (hasProductAccess(productId)) {
          setState('has_access')
          return
        }

        if (accessToken) {
          const res = await fetch('/api/gating/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken, productId })
          })
          const data = await res.json()
          if (data.hasAccess) {
            setState('has_access')
            return
          }
        }

        setState('no_auth')
      } catch (err) {
        logger.error('Error checking access:', err)
        setState('error')
      }
    }

    checkAccess()
  }, [productId, accessToken, hasProductAccess])

  if (state === 'loading') {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-4" />
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
        <div className="h-4 bg-gray-200 rounded w-5/6" />
      </div>
    )
  }

  if (state === 'has_access') {
    return <>{children}</>
  }

  if (state === 'error') {
    return (
      <div className="p-4 border border-red-200 rounded-lg bg-red-50">
        <p className="text-red-600">Failed to check access</p>
        <button 
          onClick={() => setState('loading')}
          className="mt-2 text-sm text-red-700 underline"
        >
          Try again
        </button>
      </div>
    )
  }

  if (blurPreview) {
    return (
      <div className="relative">
        <div style={{ filter: `blur(${blurAmount}px)`, pointerEvents: 'none' }}>
          {children}
        </div>
        {showUpgradePrompt && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm text-center">
              <div className="text-4xl mb-4">🔒</div>
              <h3 className="text-xl font-bold mb-2">{upgradePromptText}</h3>
              <a 
                href={upgradeButtonUrl || redirectTo}
                className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
              >
                {upgradeButtonText}
              </a>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-8 border-2 border-dashed border-gray-300 rounded-xl">
      {showUpgradePrompt && (
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h3 className="text-xl font-bold mb-2">{upgradePromptText}</h3>
          <a 
            href={upgradeButtonUrl || redirectTo}
            className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
          >
            {upgradeButtonText}
          </a>
        </div>
      )}
    </div>
  )
}

addPropertyControls(GatedSection, {
  productId: {
    type: ControlType.String,
    title: 'Product ID',
    placeholder: 'prod_abc123'
  },
  redirectTo: {
    type: ControlType.String,
    title: 'Redirect URL',
    defaultValue: '/pricing'
  },
  blurPreview: {
    type: ControlType.Boolean,
    title: 'Blur Preview',
    defaultValue: true
  },
  blurAmount: {
    type: ControlType.Number,
    title: 'Blur Amount',
    defaultValue: 8,
    min: 2,
    max: 20
  },
  showUpgradePrompt: {
    type: ControlType.Boolean,
    title: 'Show Upgrade Prompt',
    defaultValue: true
  },
  upgradePromptText: {
    type: ControlType.String,
    title: 'Prompt Text',
    defaultValue: 'Unlock this content'
  },
  upgradeButtonText: {
    type: ControlType.String,
    title: 'Button Text',
    defaultValue: 'Upgrade Now'
  },
  upgradeButtonUrl: {
    type: ControlType.String,
    title: 'Button URL',
    placeholder: '/pricing'
  }
})
