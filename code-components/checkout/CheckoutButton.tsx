import React, { useState, useEffect } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import EmbeddedCheckout from './EmbeddedCheckout'

interface CheckoutButtonProps {
  planId: string
  buttonText?: string
  buttonStyle?: 'filled' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  showPrice?: boolean
  color?: string
  borderRadius?: number
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[CheckoutButton]', ...args),
  error: (...args: any[]) => console.error('[CheckoutButton]', ...args)
}

export default function CheckoutButton({
  planId,
  buttonText = 'Buy Now',
  buttonStyle = 'filled',
  size = 'md',
  fullWidth = false,
  showPrice = false,
  color = '#7B61FF',
  borderRadius = 8
}: CheckoutButtonProps) {
  const [plan, setPlan] = useState<any>(null)
  const [isVerifying, setIsVerifying] = useState(false)
  const { user, accessToken } = useAuthStore()

  const userHasPlan = () => {
    return user?.activeMemberships.some(m => m.productId === planId)
  }

  const getSizeClasses = () => {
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
        return 'border-2 bg-transparent hover:bg-opacity-10'
      case 'ghost':
        return 'bg-transparent hover:bg-opacity-10'
      default:
        return 'text-white hover:opacity-90'
    }
  }

  const getButtonStyle = () => {
    const style: React.CSSProperties = { borderRadius: `${borderRadius}px` }
    if (buttonStyle === 'filled') {
      style.backgroundColor = color
    } else {
      style.borderColor = color
      style.color = color
    }
    return style
  }

  const getButtonText = () => {
    if (userHasPlan()) {
      return 'Manage'
    }
    return buttonText
  }

  return (
    <EmbeddedCheckout planId={planId} triggerStyle="custom">
      <button
        className={`font-semibold transition-all duration-200 ${getSizeClasses()} ${getStyleClasses()} ${fullWidth ? 'w-full' : ''}`}
        style={getButtonStyle()}
      >
        {getButtonText()}
      </button>
    </EmbeddedCheckout>
  )
}

addPropertyControls(CheckoutButton, {
  planId: {
    type: ControlType.String,
    title: 'Plan ID',
    placeholder: 'plan_abc123'
  },
  buttonText: {
    type: ControlType.String,
    title: 'Button Text',
    defaultValue: 'Buy Now'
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
  fullWidth: {
    type: ControlType.Boolean,
    title: 'Full Width',
    defaultValue: false
  },
  showPrice: {
    type: ControlType.Boolean,
    title: 'Show Price',
    defaultValue: false
  },
  color: {
    type: ControlType.Color,
    title: 'Color',
    defaultValue: '#7B61FF'
  },
  borderRadius: {
    type: ControlType.Number,
    title: 'Border Radius',
    defaultValue: 8,
    min: 0,
    max: 50
  }
})
