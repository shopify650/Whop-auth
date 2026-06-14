import React, { useState, useEffect, useRef, useCallback } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import { decodeJWT, isTokenExpired, secureRetrieve } from '../shared/token-manager'

interface WhopGuardProps {
  productId: string
  redirectTo?: string
  loadingStyle?: 'spinner' | 'skeleton' | 'blur' | 'none'
  verifyOnMount?: boolean
  refreshInterval?: number
  children: React.ReactNode
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[WhopGuard]', ...args),
  error: (...args: any[]) => console.error('[WhopGuard]', ...args)
}

export default function WhopGuard({
  productId,
  redirectTo = '/pricing',
  loadingStyle = 'spinner',
  verifyOnMount = true,
  refreshInterval = 300,
  children
}: WhopGuardProps) {
  const [state, setState] = useState<'loading' | 'no_access' | 'has_access' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const { accessToken, isAuthenticated, user, clearUser, hasProductAccess, backendUrl } = useAuthStore()

  const verifyAccess = useCallback(async (token: string, product: string, retries = 3) => {
    try {
      logger.debug('Verifying access for product:', product)
      const res = await fetch(`${backendUrl}/api/gating/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: token, productId: product })
      })
      
      if (!res.ok) throw new Error('Verification failed')
      
      const data = await res.json()
      return data.hasAccess
    } catch (err) {
      if (retries > 0) {
        logger.debug(`Retrying verification (${retries} left)`)
        await new Promise(r => setTimeout(r, 1000))
        return verifyAccess(token, product, retries - 1)
      }
      throw err
    }
  }, [backendUrl])

  const redirect = useCallback(() => {
    logger.debug('Redirecting to:', redirectTo)
    window.location.href = redirectTo
  }, [redirectTo])

  useEffect(() => {
    const sessionData = secureRetrieve('whopauth_session')
    if (!sessionData) {
      setState('no_access')
      redirect()
      return
    }

    try {
      const session = JSON.parse(sessionData)
      const token = session.state?.accessToken
      
      if (!token || isTokenExpired(token)) {
        setState('no_access')
        clearUser()
        redirect()
        return
      }

      setState('loading')
    } catch {
      setState('no_access')
      clearUser()
      redirect()
    }
  }, [redirect, clearUser])

  useEffect(() => {
    if (!verifyOnMount || !accessToken || state !== 'loading') return

    const runVerification = async () => {
      try {
        const hasAccessServer = await verifyAccess(accessToken, productId)
        const hasAccessLocal = hasProductAccess(productId)
        
        if (hasAccessServer || hasAccessLocal) {
          setState('has_access')
          setTimeout(() => setIsRevealed(true), 100)
        } else {
          setState('no_access')
          redirect()
        }
      } catch (err) {
        logger.error('Verification error:', err)
        setError('Access verification unavailable')
        setState('error')
      }
    }

    runVerification()
  }, [verifyOnMount, accessToken, productId, verifyAccess, redirect, hasProductAccess, state])

  useEffect(() => {
    if (state === 'has_access') {
      refreshIntervalRef.current = setInterval(() => {
        if (accessToken) {
          verifyAccess(accessToken, productId).catch(err => {
            logger.error('Refresh verification failed:', err)
          })
        }
      }, refreshInterval * 1000)
    }

    return () => {
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current)
    }
  }, [state, refreshInterval, accessToken, productId, verifyAccess])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && state === 'has_access' && accessToken) {
        verifyAccess(accessToken, productId).catch(err => logger.error('Tab focus verification failed:', err))
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [state, accessToken, productId, verifyAccess])

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'whopauth_session' && e.oldValue && !e.newValue) {
        logger.debug('Detected session tampering')
        clearUser()
        redirect()
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [clearUser, redirect])

  const renderLoading = () => {
    switch (loadingStyle) {
      case 'spinner':
        return (
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        )
      case 'skeleton':
        return (
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-5/6" />
          </div>
        )
      case 'blur':
        return <div style={{ filter: 'blur(20px)', opacity: 0.5 }}>{children}</div>
      default:
        return null
    }
  }

  if (state === 'loading') {
    return renderLoading()
  }

  if (state === 'error') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <p className="text-gray-600 mb-4">{error}</p>
        <button 
          onClick={() => {
            setRetryCount(c => c + 1)
            setState('loading')
          }}
          className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  if (state === 'has_access') {
    return (
      <div 
        className="transition-opacity duration-500"
        style={{ opacity: isRevealed ? 1 : 0 }}
      >
        {children}
      </div>
    )
  }

  return null
}

addPropertyControls(WhopGuard, {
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
  loadingStyle: {
    type: ControlType.Enum,
    title: 'Loading Style',
    defaultValue: 'spinner',
    options: ['spinner', 'skeleton', 'blur', 'none']
  },
  verifyOnMount: {
    type: ControlType.Boolean,
    title: 'Verify on Mount',
    defaultValue: true
  },
  refreshInterval: {
    type: ControlType.Number,
    title: 'Refresh Interval (seconds)',
    defaultValue: 300,
    min: 60,
    max: 3600
  }
})
