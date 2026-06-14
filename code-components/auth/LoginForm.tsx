import React, { useState } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import SignInWithWhop from './SignInWithWhop'

interface LoginFormProps {
  title?: string
  subtitle?: string
  backgroundColor?: string
  textColor?: string
  accentColor?: string
  borderRadius?: number
  padding?: number
  showGuestOption?: boolean
}

export default function LoginForm({
  title = 'Welcome Back',
  subtitle = 'Sign in to continue to your account',
  backgroundColor = '#ffffff',
  textColor = '#111827',
  accentColor = '#7B61FF',
  borderRadius = 16,
  padding = 32,
  showGuestOption = true
}: LoginFormProps) {
  const [guestEmail, setGuestEmail] = useState('')

  return (
    <div
      className="w-full max-w-md mx-auto animate-fadeUp"
      style={{ backgroundColor, borderRadius, padding }}
    >
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl"
            style={{ backgroundColor: accentColor }}
          >
            W
          </div>
        </div>
        <h2
          className="text-2xl font-bold mb-2"
          style={{ color: textColor }}
        >
          {title}
        </h2>
        <p
          className="text-gray-500"
          style={{ color: textColor + '99' }}
        >
          {subtitle}
        </p>
      </div>

      <div className="mb-6">
        <SignInWithWhop
          width="full"
          primaryColor={accentColor}
        />
      </div>

      {showGuestOption && (
        <>
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-sm text-gray-400">or continue as guest</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button className="w-full py-3 bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition-colors">
              Continue
            </button>
          </div>
        </>
      )}

      <p className="text-center mt-6 text-sm text-gray-500">
        Don't have an account?{' '}
        <a href="#" className="font-semibold" style={{ color: accentColor }}>
          Sign up
        </a>
      </p>

      <style>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeUp {
          animation: fadeUp 0.5s ease-out;
        }
      `}</style>
    </div>
  )
}

addPropertyControls(LoginForm, {
  title: {
    type: ControlType.String,
    title: 'Title',
    defaultValue: 'Welcome Back'
  },
  subtitle: {
    type: ControlType.String,
    title: 'Subtitle',
    defaultValue: 'Sign in to continue to your account'
  },
  backgroundColor: {
    type: ControlType.Color,
    title: 'Background',
    defaultValue: '#ffffff'
  },
  textColor: {
    type: ControlType.Color,
    title: 'Text Color',
    defaultValue: '#111827'
  },
  accentColor: {
    type: ControlType.Color,
    title: 'Accent Color',
    defaultValue: '#7B61FF'
  },
  borderRadius: {
    type: ControlType.Number,
    title: 'Border Radius',
    defaultValue: 16,
    min: 0,
    max: 32
  },
  padding: {
    type: ControlType.Number,
    title: 'Padding',
    defaultValue: 32,
    min: 16,
    max: 64
  },
  showGuestOption: {
    type: ControlType.Boolean,
    title: 'Show Guest Option',
    defaultValue: true
  }
})
