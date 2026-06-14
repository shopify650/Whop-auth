import React, { useState, useEffect } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'

interface GatedPageProps {
  productId: string
  redirectTo?: string
  mode?: 'hard' | 'soft'
  gateCheckFrequency?: 'always' | 'once_per_session' | 'once_per_hour'
  children: React.ReactNode
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[GatedPage]', ...args),
  error: (...args: any[]) => console.error('[GatedPage]', ...args)
}

export default function GatedPage({
  productId,
  redirectTo = '/pricing',
  mode = 'hard',
  gateCheckFrequency = 'always',
  children
}: GatedPageProps) {
  const [state, setState] = useState<'loading' | 'has_access' | 'no_access'>('loading')
  const { hasProductAccess, accessToken, backendUrl } = useAuthStore()

  useEffect(() => {
    const checkAccess = async () => {
      if (gateCheckFrequency === 'once_per_session') {
        const checked = sessionStorage.getItem(`gated_${productId}`)
        if (checked === 'true') {
          setState('has_access')
          return
        }
      } else if (gateCheckFrequency === 'once_per_hour') {
        const checked = localStorage.getItem(`gated_${productId}_time`)
        if (checked) {
          const lastChecked = parseInt(checked)
          if (Date.now() - lastChecked < 3600000) {
            setState('has_access')
            return
          }
        }
      }

      if (hasProductAccess(productId)) {
        setState('has_access')
        if (gateCheckFrequency === 'once_per_session') {
          sessionStorage.setItem(`gated_${productId}`, 'true')
        } else if (gateCheckFrequency === 'once_per_hour') {
          localStorage.setItem(`gated_${productId}_time`, Date.now().toString())
        }
        return
      }

      if (accessToken) {
        const res = await fetch(`${backendUrl}/api/gating/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken, productId })
        })
        const data = await res.json()
        if (data.hasAccess) {
          setState('has_access')
          if (gateCheckFrequency === 'once_per_session') {
            sessionStorage.setItem(`gated_${productId}`, 'true')
          } else if (gateCheckFrequency === 'once_per_hour') {
            localStorage.setItem(`gated_${productId}_time`, Date.now().toString())
          }
          return
        }
      }

      setState('no_access')
    }

    checkAccess()
  }, [productId, hasProductAccess, accessToken, gateCheckFrequency])

  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (state === 'has_access') {
    return <>{children}</>
  }

  if (mode === 'hard') {
    if (typeof window !== 'undefined') {
      window.location.href = redirectTo
    }
    return null
  }

  return (
    <div className="relative">
      <div className="opacity-50 filter blur-sm pointer-events-none">{children}</div>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full mx-4">
          <div className="text-6xl text-center mb-6">🔒</div>
          <h2 className="text-2xl font-bold text-center mb-4">Premium Content</h2>
          <p className="text-gray-600 text-center mb-8">
            Unlock this page with a membership
          </p>
          <a 
            href={redirectTo}
            className="block w-full py-4 bg-purple-600 text-white text-center font-semibold rounded-xl hover:bg-purple-700 transition-colors"
          >
            Get Access Now
          </a>
        </div>
      </div>
    </div>
  )
}

addPropertyControls(GatedPage, {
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
  mode: {
    type: ControlType.Enum,
    title: 'Mode',
    defaultValue: 'hard',
    options: ['hard', 'soft']
  },
  gateCheckFrequency: {
    type: ControlType.Enum,
    title: 'Check Frequency',
    defaultValue: 'always',
    options: ['always', 'once_per_session', 'once_per_hour']
  }
})
