import React, { useState, useLayoutEffect, useEffect, useRef, useCallback } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import { decodeJWT, isTokenExpired, secureRetrieve, secureStore } from '../shared/token-manager'

/**
 * @typedef TheLockProps
 * @property {string} productId - Whop product ID (required)
 * @property {string} [redirectTo="/pricing"] - URL to redirect unauthorized users
 * @property {"strict" | "graceful"} [mode="strict"] - Strict mode (redirect on any error) or graceful (show retry)
 * @property {"vault" | "fade" | "slide" | "dissolve"} [lockStyle="vault"] - Unlock animation style
 * @property {string} [backgroundColor="#0a0a0a"] - Overlay background color
 * @property {string} [accentColor="#7B61FF"] - Primary accent color
 * @property {string} [textColor="#ffffff"] - Text color
 * @property {string} [logoImage] - Custom logo to show during loading
 * @property {number} [logoSize=64] - Logo size in pixels
 * @property {string} [loadingText="Verifying access..."] - Loading text
 * @property {boolean} [showSpinner=true] - Show loading spinner
 * @property {"ring" | "dots" | "bars" | "pulse"} [spinnerStyle="ring"] - Spinner style
 * @property {boolean} [showCountdown=true] - Show countdown before redirect
 * @property {number} [countdownSeconds=3] - Countdown duration
 * @property {string} [unauthorizedMessage="Access required"] - Unauthorized message
 * @property {React.ReactNode} children - The page content to unlock
 */
interface TheLockProps {
  productId: string
  redirectTo?: string
  mode?: 'strict' | 'graceful'
  lockStyle?: 'vault' | 'fade' | 'slide' | 'dissolve'
  backgroundColor?: string
  accentColor?: string
  textColor?: string
  logoImage?: string
  logoSize?: number
  loadingText?: string
  showSpinner?: boolean
  spinnerStyle?: 'ring' | 'dots' | 'bars' | 'pulse'
  showCountdown?: boolean
  countdownSeconds?: number
  unauthorizedMessage?: string
  children: React.ReactNode
}

type LockPhase = 'shield' | 'verifying' | 'unlocking' | 'unlocked' | 'denied' | 'error'

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[TheLock]', ...args),
  error: (...args: any[]) => console.error('[TheLock]', ...args)
}

/**
 * Get cache key for verification result
 * @param {string} productId - Product ID
 * @param {string | null} userId - User ID
 * @returns {string} Cache key
 */
const getCacheKey = (productId: string, userId: string | null): string => {
  const now = Date.now()
  const roundedTimestamp = Math.floor(now / 60000) * 60000
  return `whopauth_verify_${productId}_${userId || 'anonymous'}_${roundedTimestamp}`
}

/**
 * The Lock — the hero component of WhopAuth. An impenetrable, beautifully animated security layer.
 *
 * @param {TheLockProps} props - Component properties
 * @returns {React.ReactNode} The Lock component
 */
export default function TheLock({
  productId,
  redirectTo = '/pricing',
  mode = 'strict',
  lockStyle = 'vault',
  backgroundColor = '#0a0a0a',
  accentColor = '#7B61FF',
  textColor = '#ffffff',
  logoImage,
  logoSize = 64,
  loadingText = 'Verifying access...',
  showSpinner = true,
  spinnerStyle = 'ring',
  showCountdown = true,
  countdownSeconds = 3,
  unauthorizedMessage = 'Access required',
  children
}: TheLockProps) {
  const [phase, setPhase] = useState<LockPhase>('shield')
  const [progress, setProgress] = useState(0)
  const [countdown, setCountdown] = useState(countdownSeconds)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { hasProductAccess, accessToken, clearUser, user, refreshToken_ } = useAuthStore()
  const unlockTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const tokenRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // PHASE 1: INSTANT SHIELD (SYNCHRONOUS)
  useLayoutEffect(() => {
    logger.debug('🔒 Phase 1: Instant Shield Activated')
    const sessionData = secureRetrieve('whopauth_session')
    
    if (sessionData) {
      try {
        const session = JSON.parse(sessionData)
        const token = session.state?.accessToken
        const expiresAt = session.state?.tokenExpiresAt
        
        if (token && !isTokenExpired(token)) {
          logger.debug('✅ Token valid, moving to Phase 2')
          setPhase('verifying')
          return
        }
      } catch {
        logger.debug('❌ Corrupted session')
        localStorage.removeItem('whopauth_session')
      }
    }

    // No valid token = handle based on mode
    if (mode === 'strict') {
      logger.debug('❌ No valid token, redirecting')
      window.location.replace(redirectTo)
    } else {
      setPhase('denied')
    }
  }, [redirectTo, mode])

  /**
   * Verify access with server
   * @param {boolean} [silent=false] - Silent re-verification (no UI changes)
   * @param {boolean} [forced=false] - Force re-verification even if cached
   */
  const verifyAccess = useCallback(async (silent: boolean = false, forced: boolean = false) => {
    const cacheKey = getCacheKey(productId, user?.userId || null)
    
    if (!forced) {
      const cached = sessionStorage.getItem(cacheKey)
      if (cached) {
        logger.debug('✅ Using cached verification result')
        const cacheData = JSON.parse(cached)
        if (cacheData.hasAccess) {
          if (!silent) {
            setProgress(100)
            startUnlock()
          }
          return
        }
      }
    }

    if (!silent) {
      setPhase('verifying')
      setProgress(0)
    }

    try {
      const sessionData = secureRetrieve('whopauth_session')
      const session = JSON.parse(sessionData!)
      const token = session.state?.accessToken

      if (!silent) {
        const progressInterval = setInterval(() => {
          setProgress(p => Math.min(p + 10, 90))
        }, 200)
      }

      if (hasProductAccess(productId)) {
        logger.debug('✅ Local access check passed')
        sessionStorage.setItem(cacheKey, JSON.stringify({ hasAccess: true, timestamp: Date.now() }))
        if (!silent) {
          setProgress(100)
          startUnlock()
        }
        return
      }

      const res = await fetch('/api/gating/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: token, productId, siteId: 'default' })
      })

      const data = await res.json()
      
      sessionStorage.setItem(cacheKey, JSON.stringify({ hasAccess: data.hasAccess, timestamp: Date.now() }))
      
      if (!silent) {
        setProgress(100)
      }
      
      if (data.hasAccess) {
        if (!silent) {
          startUnlock()
        }
      } else {
        if (!silent) {
          setPhase('denied')
        }
      }
    } catch (err) {
      logger.error('Verification error:', err)
      if (mode === 'strict') {
        window.location.replace(redirectTo)
      } else {
        setErrorMessage('Network error. Please try again.')
        setPhase('error')
      }
    }
  }, [productId, user?.userId, hasProductAccess, mode, redirectTo])

  // PHASE 2: SERVER VERIFICATION
  useEffect(() => {
    if (phase === 'verifying') {
      verifyAccess()
    }
  }, [phase, verifyAccess])

  // UNAUTHORIZED: Countdown redirect
  useEffect(() => {
    if (phase === 'denied' && showCountdown) {
      setCountdown(countdownSeconds)
      countdownIntervalRef.current = setInterval(() => {
        setCountdown(c => {
          if (c <= 1) {
            clearInterval(countdownIntervalRef.current!)
            window.location.replace(redirectTo)
            return 0
          }
          return c - 1
        })
      }, 1000)
    }

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    }
  }, [phase, showCountdown, countdownSeconds, redirectTo])

  // Re-verify on tab focus
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && phase === 'unlocked') {
        verifyAccess(true)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [phase, verifyAccess])

  // Anti-tampering: Watch localStorage changes
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'whopauth_session') {
        if (event.newValue !== event.oldValue) {
          logger.debug('🔍 Session tampering detected, re-verifying')
          verifyAccess(false, true)
        }
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [verifyAccess])

  // Session expiry handling + auto-refresh
  useEffect(() => {
    if (!accessToken) return
    
    const checkExpiry = async () => {
      try {
        const decoded = decodeJWT(accessToken)
        if (!decoded?.exp) return
        
        const expiryMs = decoded.exp * 1000
        const now = Date.now()
        const timeUntilExpiry = expiryMs - now
        
        if (timeUntilExpiry < 60000) { // Less than 1 minute
          const refreshed = await refreshToken_()
          if (!refreshed) {
            setPhase('denied')
          }
        }
      } catch (err) {
        logger.error('Expiry check error:', err)
      }
    }

    tokenRefreshIntervalRef.current = setInterval(checkExpiry, 30000) // Check every 30 seconds
    return () => {
      if (tokenRefreshIntervalRef.current) clearInterval(tokenRefreshIntervalRef.current)
    }
  }, [accessToken, refreshToken_])

  const startUnlock = () => {
    setPhase('unlocking')
    unlockTimeoutRef.current = setTimeout(() => {
      setPhase('unlocked')
    }, lockStyle === 'vault' ? 600 : lockStyle === 'dissolve' ? 800 : lockStyle === 'slide' ? 500 : 400)
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (unlockTimeoutRef.current) clearTimeout(unlockTimeoutRef.current)
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
      if (tokenRefreshIntervalRef.current) clearInterval(tokenRefreshIntervalRef.current)
    }
  }, [])

  // Spinner component
  const renderSpinner = () => {
    if (!showSpinner) return null

    switch (spinnerStyle) {
      case 'dots':
        return (
          <div className="flex gap-2 justify-center mt-4">
            <div className="w-3 h-3 rounded-full animate-bounce" style={{ background: accentColor, animationDelay: '0ms' }} />
            <div className="w-3 h-3 rounded-full animate-bounce" style={{ background: accentColor, animationDelay: '150ms' }} />
            <div className="w-3 h-3 rounded-full animate-bounce" style={{ background: accentColor, animationDelay: '300ms' }} />
          </div>
        )
      case 'bars':
        return (
          <div className="flex gap-1 justify-center mt-4 items-end h-8">
            <div className="w-1 rounded-full animate-pulse" style={{ background: accentColor, height: '40%', animationDelay: '0ms' }} />
            <div className="w-1 rounded-full animate-pulse" style={{ background: accentColor, height: '70%', animationDelay: '150ms' }} />
            <div className="w-1 rounded-full animate-pulse" style={{ background: accentColor, height: '100%', animationDelay: '300ms' }} />
            <div className="w-1 rounded-full animate-pulse" style={{ background: accentColor, height: '70%', animationDelay: '450ms' }} />
            <div className="w-1 rounded-full animate-pulse" style={{ background: accentColor, height: '40%', animationDelay: '600ms' }} />
          </div>
        )
      case 'pulse':
        return (
          <div className="flex justify-center mt-4">
            <div className="w-10 h-10 rounded-full animate-ping" style={{ background: accentColor, opacity: 0.5 }} />
          </div>
        )
      default: // ring
        return (
          <div className="flex justify-center mt-4">
            <div 
              className="w-10 h-10 rounded-full border-4 animate-spin"
              style={{ 
                borderColor: `${accentColor}33`, 
                borderTopColor: accentColor 
              }} 
            />
          </div>
        )
    }
  }

  if (phase === 'unlocked') {
    return <>{children}</>
  }

  const getUnlockAnimationClass = () => {
    switch (lockStyle) {
      case 'vault':
        return 'animate-vault-open'
      case 'fade':
        return 'animate-fade-clear'
      case 'slide':
        return 'animate-slide-up'
      case 'dissolve':
        return 'animate-dissolve'
      default:
        return 'animate-vault-open'
    }
  }

  return (
    <>
      {/* Page Content (Hidden Behind Lock) */}
      <div className={phase === 'unlocking' ? '' : 'hidden'} aria-hidden="true">
        {children}
      </div>

      {/* The Lock Overlay */}
      <div 
        className={`fixed inset-0 z-[2147483647] flex items-center justify-center overflow-hidden ${
          phase === 'unlocking' ? getUnlockAnimationClass() : ''
        }`}
        style={{ 
          backgroundColor,
        }}
      >
        {/* Vault Doors Animation */}
        {lockStyle === 'vault' && (
          <div className="absolute inset-0 flex">
            <div 
              className="w-1/2 h-full transition-transform duration-600 ease-out"
              style={{ 
                backgroundColor, 
                transform: phase === 'unlocking' ? 'translateX(-100%)' : 'translateX(0)'
              }}
            />
            <div 
              className="w-1/2 h-full transition-transform duration-600 ease-out"
              style={{ 
                backgroundColor, 
                transform: phase === 'unlocking' ? 'translateX(100%)' : 'translateX(0)'
              }}
            />
          </div>
        )}

        {/* Lock UI (Visible During Shield/Verifying/Denied/Error) */}
        <div className="relative z-10 text-center max-w-md px-8" style={{ color: textColor }}>
          {/* Logo/Icon */}
          <div 
            className="mb-8 transition-all duration-300"
            style={{ 
              opacity: phase === 'unlocking' ? 0 : 1,
              transform: phase === 'unlocking' ? 'scale(0.8)' : 'scale(1)'
            }}
          >
            {logoImage ? (
              <div style={{ position: 'relative' }}>
                <img 
                  src={logoImage} 
                  alt="Logo" 
                  style={{ 
                    width: `${logoSize}px`, 
                    height: `${logoSize}px`, 
                    borderRadius: '16px',
                    objectFit: 'contain'
                  }}
                />
                {(phase === 'verifying') && (
                  <div 
                    className="absolute -inset-2 rounded-2xl animate-pulse"
                    style={{ 
                      border: `2px solid ${accentColor}`, 
                      opacity: 0.3
                    }} 
                  />
                )}
              </div>
            ) : (
              <div 
                className="mx-auto rounded-full flex items-center justify-center relative"
                style={{ 
                  width: `${logoSize}px`, 
                  height: `${logoSize}px`,
                  background: `linear-gradient(135deg, ${accentColor}, ${accentColor}99)`
                }}
              >
                <svg 
                  width={logoSize * 0.5} 
                  height={logoSize * 0.5} 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke={textColor} 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                {(phase === 'verifying') && (
                  <div 
                    className="absolute -inset-2 rounded-full animate-ping"
                    style={{ 
                      border: `2px solid ${accentColor}`, 
                      opacity: 0.3
                    }} 
                  />
                )}
              </div>
            )}
          </div>

          {/* SHIELD/VERIFYING State */}
          {(phase === 'shield' || phase === 'verifying') && (
            <>
              <h2 className="text-2xl font-bold mb-3">{loadingText}</h2>
              {renderSpinner()}
              {phase === 'verifying' && (
                <div className="w-full h-1.5 rounded-full overflow-hidden mt-6" style={{ background: `${textColor}22` }}>
                  <div 
                    className="h-full rounded-full transition-all duration-200"
                    style={{ width: `${progress}%`, background: accentColor }}
                  />
                </div>
              )}
            </>
          )}

          {/* DENIED State */}
          {phase === 'denied' && (
            <>
              <div 
                className="mb-4 px-4 py-2 rounded-full animate-pulse"
                style={{ 
                  background: `rgba(239, 68, 68, 0.2)`,
                  border: '1px solid rgba(239, 68, 68, 0.5)'
                }}
              >
                <span className="text-red-400 font-semibold">🔒 {unauthorizedMessage}</span>
              </div>
              {showCountdown && (
                <p className="text-lg opacity-80">
                  Redirecting in <span className="font-bold text-2xl">{countdown}</span>...
                </p>
              )}
            </>
          )}

          {/* ERROR State */}
          {phase === 'error' && (
            <>
              <h2 className="text-xl font-bold mb-3 text-red-400">⚠️ {errorMessage || 'Something went wrong'}</h2>
              <button 
                onClick={() => verifyAccess(false, true)}
                className="mt-4 px-6 py-3 rounded-xl font-semibold transition-opacity hover:opacity-90"
                style={{ background: accentColor, color: textColor }}
              >
                Try Again
              </button>
            </>
          )}
        </div>
      </div>

      {/* CSS Keyframes */}
      <style>{`
        @keyframes vault-open {
          0% { opacity: 1; }
          99% { opacity: 1; }
          100% { opacity: 0; pointer-events: none; }
        }

        @keyframes fade-clear {
          0% { opacity: 1; }
          100% { opacity: 0; pointer-events: none; }
        }

        @keyframes slide-up {
          0% { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(-100%); opacity: 0; pointer-events: none; }
        }

        @keyframes dissolve {
          0% { opacity: 1; }
          100% { opacity: 0; pointer-events: none; }
        }

        @keyframes ping {
          0% { transform: scale(1); opacity: 1; }
          75%, 100% { transform: scale(2); opacity: 0; }
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .animate-vault-open {
          animation: vault-open 600ms ease-out forwards;
        }

        .animate-fade-clear {
          animation: fade-clear 400ms ease-in-out forwards;
        }

        .animate-slide-up {
          animation: slide-up 500ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        .animate-dissolve {
          animation: dissolve 800ms forwards;
        }

        .animate-ping {
          animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }

        .animate-bounce {
          animation: bounce 1s infinite;
        }

        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </>
  )
}

// Framer Property Controls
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
  mode: {
    type: ControlType.Enum,
    title: 'Mode',
    defaultValue: 'strict',
    options: ['strict', 'graceful'],
    optionTitles: ['Strict (redirect)', 'Graceful (retry)']
  },
  lockStyle: {
    type: ControlType.Enum,
    title: 'Unlock Style',
    defaultValue: 'vault',
    options: ['vault', 'fade', 'slide', 'dissolve'],
    optionTitles: ['Vault Open', 'Fade Clear', 'Slide Up', 'Dissolve']
  },
  backgroundColor: {
    type: ControlType.Color,
    title: 'Background',
    defaultValue: '#0a0a0a'
  },
  accentColor: {
    type: ControlType.Color,
    title: 'Accent Color',
    defaultValue: '#7B61FF'
  },
  textColor: {
    type: ControlType.Color,
    title: 'Text Color',
    defaultValue: '#ffffff'
  },
  logoImage: {
    type: ControlType.Image,
    title: 'Logo'
  },
  logoSize: {
    type: ControlType.Number,
    title: 'Logo Size',
    defaultValue: 64,
    min: 32,
    max: 128
  },
  loadingText: {
    type: ControlType.String,
    title: 'Loading Text',
    defaultValue: 'Verifying access...'
  },
  showSpinner: {
    type: ControlType.Boolean,
    title: 'Show Spinner',
    defaultValue: true
  },
  spinnerStyle: {
    type: ControlType.Enum,
    title: 'Spinner Style',
    defaultValue: 'ring',
    options: ['ring', 'dots', 'bars', 'pulse']
  },
  showCountdown: {
    type: ControlType.Boolean,
    title: 'Show Countdown',
    defaultValue: true
  },
  countdownSeconds: {
    type: ControlType.Number,
    title: 'Countdown (s)',
    defaultValue: 3,
    min: 1,
    max: 10
  },
  unauthorizedMessage: {
    type: ControlType.String,
    title: 'Unauthorized Message',
    defaultValue: 'Access required'
  }
})
