import React from 'react'
import { addPropertyControls, ControlType } from 'framer'
import SignInWithWhop from './SignInWithWhop'

interface RegisterLayoutProps {
  title?: string
  subtitle?: string
  backgroundColor?: string
  textColor?: string
  accentColor?: string
  borderRadius?: number
  padding?: number
}

export default function RegisterLayout({
  title = 'Create your account',
  subtitle = 'Get instant access with Whop',
  backgroundColor = '#ffffff',
  textColor = '#111827',
  accentColor = '#7B61FF',
  borderRadius = 16,
  padding = 32
}: RegisterLayoutProps) {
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

      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-sm text-gray-400">or</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      <a
        href="https://whop.com/signup"
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full py-3 text-center border border-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors mb-6"
      >
        Create Whop Account
      </a>

      <div className="space-y-3 mb-8">
        <div className="flex items-center gap-3">
          <span className="text-green-500 text-xl">✓</span>
          <span className="text-gray-600">Instant access</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-green-500 text-xl">✓</span>
          <span className="text-gray-600">Cancel anytime</span>
        </div>
      </div>

      <p className="text-center text-sm text-gray-500">
        Already have an account?{' '}
        <a href="#" className="font-semibold" style={{ color: accentColor }}>
          Sign in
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

addPropertyControls(RegisterLayout, {
  title: {
    type: ControlType.String,
    title: 'Title',
    defaultValue: 'Create your account'
  },
  subtitle: {
    type: ControlType.String,
    title: 'Subtitle',
    defaultValue: 'Get instant access with Whop'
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
  }
})
