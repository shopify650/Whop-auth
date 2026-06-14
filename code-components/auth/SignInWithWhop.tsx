import React, { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '../shared/auth-store'
import { addPropertyControls, ControlType } from 'framer'

const WhopLogo = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"
      fill="currentColor"
    />
  </svg>
)

interface SignInWithWhopProps {
  buttonText?: string
  buttonStyle?: 'filled' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  width?: 'auto' | 'full'
  showWhopLogo?: boolean
  primaryColor?: string
  borderRadius?: number
  onLoginSuccess?: string
  backendUrl?: string
}

export default function SignInWithWhop({
  buttonText = 'Sign in with Whop',
  buttonStyle = 'filled',
  size = 'md',
  width = 'auto',
  showWhopLogo = true,
  primaryColor = '#7B61FF',
  borderRadius = 8,
  onLoginSuccess,
  backendUrl = 'https://your-backend.vercel.app'
}: SignInWithWhopProps) {
  const { isAuthenticated, setUser, setBackendUrl } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shake, setShake] = useState(false)
  const popupRef = useRef<Window | null>(null)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (backendUrl) {
      setBackendUrl(backendUrl)
    }
    if (isAuthenticated) return
  }, [isAuthenticated, backendUrl, setBackendUrl])

  const handleSignIn = async () => {
    setIsLoading(true)
    setError(null)
    const readKey = crypto.randomUUID()
    sessionStorage.setItem('whop_read_key', readKey)

    const loginUrl = `${backendUrl}/api/auth/login?readKey=${readKey}`
    popupRef.current = window.open(
      loginUrl,
      'Whop Login',
      'width=600,height=700,scrollbars=yes'
    )

    const pollToken = () => {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const res = await fetch(
            `${backendUrl}/api/auth/token?readKey=${readKey}`
          )
          const data = await res.json()
          if (data.success) {
            setUser(data.userProfile, data.tokens)
            setIsLoading(false)
            setIsSuccess(true)
            if (popupRef.current && !popupRef.current.closed) {
              popupRef.current.close()
            }
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
            setTimeout(() => {
              setIsSuccess(false)
              if (onLoginSuccess) window.location.href = onLoginSuccess
            }, 1500)
          }
        } catch (e) {
          console.error(e)
        }
      }, 2000)
    }

    timeoutRef.current = setTimeout(() => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
      setIsLoading(false)
      setError('Login timed out. Please try again.')
      setShake(true)
      setTimeout(() => setShake(false), 500)
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close()
      }
    }, 5 * 60 * 1000)

    pollToken()
  }

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return 'px-4 py-2 text-sm'
      case 'lg':
        return 'px-8 py-4 text-lg'
      default:
        return 'px-6 py-3 text-base'
    }
  }

  const getStyleClasses = () => {
    switch (buttonStyle) {
      case 'outline':
        return 'border-2 bg-transparent'
      case 'ghost':
        return 'bg-transparent'
      default:
        return 'text-white hover:opacity-90'
    }
  }

  if (isAuthenticated) return null

  return (
    <div style={{ width: width === 'full' ? '100%' : 'auto' }}>
      <button
        onClick={handleSignIn}
        disabled={isLoading || isSuccess}
        className={`flex items-center justify-center gap-2 font-semibold transition-all duration-200 rounded-${borderRadius} ${getSizeStyles()} ${getStyleClasses()} ${
          shake ? 'animate-shake' : ''
        }`}
        style={{ borderRadius: `${borderRadius}px` }}
      >
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Signing in...</span>
          </>
        ) : isSuccess ? (
          <>
            <svg
              className="w-5 h-5 text-green-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>Success!</span>
          </>
        ) : (
          <>
            {showWhopLogo && <WhopLogo />}
            <span>{buttonText}</span>
          </>
        )}
      </button>
      {error && (
        <p className="mt-2 text-sm text-red-500 text-center">{error}</p>
      )}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  )
}

addPropertyControls(SignInWithWhop, {
  buttonText: {
    type: ControlType.String,
    title: 'Button Text',
    defaultValue: 'Sign in with Whop'
  },
  buttonStyle: {
    type: ControlType.Enum,
    title: 'Button Style',
    defaultValue: 'filled',
    options: ['filled', 'outline', 'ghost']
  },
  size: {
    type: ControlType.Enum,
    title: 'Size',
    defaultValue: 'md',
    options: ['sm', 'md', 'lg']
  },
  width: {
    type: ControlType.Enum,
    title: 'Width',
    defaultValue: 'auto',
    options: ['auto', 'full']
  },
  showWhopLogo: {
    type: ControlType.Boolean,
    title: 'Show Logo',
    defaultValue: true
  },
  primaryColor: {
    type: ControlType.Color,
    title: 'Primary Color',
    defaultValue: '#7B61FF'
  },
  borderRadius: {
    type: ControlType.Number,
    title: 'Border Radius',
    defaultValue: 8,
    min: 0,
    max: 50
  },
  onLoginSuccess: {
    type: ControlType.String,
    title: 'Redirect URL',
    placeholder: '/dashboard'
  },
  backendUrl: {
    type: ControlType.String,
    title: 'Backend URL',
    defaultValue: 'https://your-backend.vercel.app'
  }
})
