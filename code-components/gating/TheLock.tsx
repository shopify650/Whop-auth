import React, { useState, useEffect } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import { decodeJWT, isTokenExpired, secureRetrieve } from '../shared/token-manager'

interface TheLockProps {
  productId: string
  redirectTo?: string
  loadingLogo?: string
  loadingText?: string
  backgroundColor?: string
  textColor?: string
  accentColor?: string
  showCountdown?: boolean
  lockStyle?: 'fullscreen' | 'overlay' | 'minimal'
  children: React.ReactNode
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[TheLock]', ...args),
  error: (...args: any[]) => console.error('[TheLock]', ...args)
}

export default function TheLock({
  productId,
  redirectTo = '/pricing',
  loadingLogo,
  loadingText = 'Verifying access...',
  backgroundColor = '#0a0a0a',
  textColor = '#ffffff',
  accentColor = '#7B61FF',
  showCountdown = true,
  lockStyle = 'fullscreen',
  children
}: TheLockProps) {
  const [state, setState] = useState<'loading' | 'success' | 'failed' | 'countdown'>('loading')
  const [countdown, setCountdown] = useState(3)
  const { hasProductAccess, accessToken, clearUser } = useAuthStore()

  useEffect(() => {
    const checkAccess = async () => {
      const sessionData = secureRetrieve('whopauth_session')
      if (!sessionData) {
        setState('failed')
        return
      }

      try {
        const session = JSON.parse(sessionData)
        const token = session.state?.accessToken
        
        if (!token || isTokenExpired(token)) {
          clearUser()
          setState('failed')
          return
        }

        if (hasProductAccess(productId)) {
          setState('success')
          return
        }

        const res = await fetch('/api/gating/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: token, productId })
        })
        const data = await res.json()
        
        if (data.hasAccess) {
          setState('success')
        } else {
          setState('failed')
        }
      } catch (err) {
        logger.error('Verification error:', err)
        setState('failed')
      }
    }

    checkAccess()
  }, [productId, hasProductAccess, clearUser])

  useEffect(() => {
    if (state === 'failed' && showCountdown) {
      const timer = setInterval(() => {
        setCountdown(c => {
          if (c <= 1) {
            clearInterval(timer)
            window.location.href = redirectTo
            return 0
          }
          return c - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    } else if (state === 'failed') {
      window.location.href = redirectTo
    }
  }, [state, showCountdown, redirectTo])

  const containerStyles = {
    backgroundColor,
    color: textColor
  }

  if (state === 'success') {
    return <>{children}</>
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={containerStyles}
    >
      <div className="text-center">
        {loadingLogo && (
          <img 
            src={loadingLogo} 
            alt="Logo" 
            className="w-16 h-16 mx-auto mb-6"
            style={{ opacity: state === 'loading' ? 1 : 0, transition: 'opacity 0.3s ease' }}
          />
        )}
        {state === 'loading' && (
          <>
            <div className="w-12 h-12 mx-auto mb-4 border-4 border-white/30 rounded-full animate-spin" style={{ borderTopColor: accentColor }} />
            <p className="text-lg font-medium">{loadingText}</p>
          </>
        )}
        {state === 'failed' && (
          <>
            <p className="text-lg mb-2">Access Denied</p>
            {showCountdown && (
              <p className="text-sm opacity-75">Redirecting in {countdown}...</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

addPropertyControls(TheLock, {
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
  loadingLogo: {
    type: ControlType.Image,
    title: 'Loading Logo'
  },
  loadingText: {
    type: ControlType.String,
    title: 'Loading Text',
    defaultValue: 'Verifying access...'
  },
  backgroundColor: {
    type: ControlType.Color,
    title: 'Background Color',
    defaultValue: '#0a0a0a'
  },
  textColor: {
    type: ControlType.Color,
    title: 'Text Color',
    defaultValue: '#ffffff'
  },
  accentColor: {
    type: ControlType.Color,
    title: 'Accent Color',
    defaultValue: '#7B61FF'
  },
  showCountdown: {
    type: ControlType.Boolean,
    title: 'Show Countdown',
    defaultValue: true
  },
  lockStyle: {
    type: ControlType.Enum,
    title: 'Lock Style',
    defaultValue: 'fullscreen',
    options: ['fullscreen', 'overlay', 'minimal']
  }
})
