import React, { useState, useEffect } from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'
import EmbeddedCheckout from './EmbeddedCheckout'

interface Plan {
  id: string
  name: string
  price: number
  currency: string
  interval: 'monthly' | 'yearly' | 'one_time'
  trialDays: number | null
  features: string[]
  isActive: boolean
  whopPlanId: string
}

interface PricingTableProps {
  companyId: string
  layout?: 'cards' | 'table' | 'minimal'
  columns?: number
  highlightedPlanId?: string
  billingToggle?: boolean
  showFeatures?: boolean
  currencyDisplay?: 'symbol' | 'code' | 'name'
  accentColor?: string
  cardBorderRadius?: number
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.debug('[PricingTable]', ...args),
  error: (...args: any[]) => console.error('[PricingTable]', ...args)
}

export default function PricingTable({
  companyId,
  layout = 'cards',
  columns = 3,
  highlightedPlanId,
  billingToggle = true,
  showFeatures = true,
  currencyDisplay = 'symbol',
  accentColor = '#7B61FF',
  cardBorderRadius = 16
}: PricingTableProps) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const { user, backendUrl } = useAuthStore()

  const formatPrice = (price: number, currency: string) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        currencyDisplay: currencyDisplay
      }).format(price)
    } catch {
      return `${currency} ${price}`
    }
  }

  const fetchPlans = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`${backendUrl}/api/checkout/products?companyId=${companyId}`)
      if (!res.ok) throw new Error('Failed to fetch plans')
      const data = await res.json()
      setPlans(data.plans || [])
    } catch (err) {
      logger.error('Error fetching plans:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (companyId) {
      fetchPlans()
    }
  }, [companyId])

  const userHasPlan = (planId: string) => {
    return user?.activeMemberships.some(m => m.productId === planId)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (layout === 'minimal') {
    return (
      <div className="space-y-4">
        {plans.map(plan => (
          <div key={plan.id} className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <h3 className="font-semibold">{plan.name}</h3>
              <p className="text-gray-600">
                {formatPrice(plan.price, plan.currency)}
                {plan.interval !== 'one_time' && `/${plan.interval.replace('ly', '')}`}
              </p>
            </div>
            <EmbeddedCheckout planId={plan.whopPlanId} triggerText={userHasPlan(plan.id) ? 'Manage' : 'Get'} />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {billingToggle && plans.some(p => p.interval !== 'one_time') && (
        <div className="flex items-center justify-center gap-4 mb-8">
          <span className={`font-medium ${billingCycle === 'monthly' ? 'text-gray-900' : 'text-gray-400'}`}>Monthly</span>
          <button 
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
            className="relative w-14 h-7 rounded-full transition-colors"
            style={{ backgroundColor: accentColor }}
          >
            <div 
              className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-transform ${billingCycle === 'yearly' ? 'translate-x-8' : 'translate-x-1'}`}
            />
          </button>
          <span className={`font-medium ${billingCycle === 'yearly' ? 'text-gray-900' : 'text-gray-400'}`}>Yearly</span>
        </div>
      )}

      <div 
        className={`grid gap-6`}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {plans.map(plan => {
          const isHighlighted = plan.whopPlanId === highlightedPlanId
          const hasPlan = userHasPlan(plan.id)
          
          return (
            <div 
              key={plan.id}
              className={`relative p-8 border-2 transition-all ${isHighlighted ? 'border-purple-500 shadow-xl' : 'border-gray-200 hover:border-gray-300'}`}
              style={{ borderRadius: `${cardBorderRadius}px` }}
            >
              {isHighlighted && (
                <div 
                  className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 text-sm font-semibold text-white rounded-full"
                  style={{ backgroundColor: accentColor }}
                >
                  Most Popular
                </div>
              )}

              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              
              <div className="mb-6">
                <span className="text-4xl font-bold">
                  {formatPrice(plan.price, plan.currency)}
                </span>
                {plan.interval !== 'one_time' && (
                  <span className="text-gray-500 ml-1">
                    /{plan.interval.replace('ly', '')}
                  </span>
                )}
              </div>

              {showFeatures && plan.features.length > 0 && (
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              )}

              {hasPlan ? (
                <button 
                  disabled
                  className="w-full py-3 bg-green-100 text-green-700 font-semibold rounded-lg cursor-not-allowed"
                >
                  Current Plan
                </button>
              ) : (
                <EmbeddedCheckout 
                  planId={plan.whopPlanId}
                  triggerText="Get Started"
                  triggerColor={isHighlighted ? accentColor : '#374151'}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

addPropertyControls(PricingTable, {
  companyId: {
    type: ControlType.String,
    title: 'Company ID',
    placeholder: 'comp_abc123'
  },
  layout: {
    type: ControlType.Enum,
    title: 'Layout',
    defaultValue: 'cards',
    options: ['cards', 'table', 'minimal']
  },
  columns: {
    type: ControlType.Number,
    title: 'Columns',
    defaultValue: 3,
    min: 1,
    max: 4
  },
  highlightedPlanId: {
    type: ControlType.String,
    title: 'Highlighted Plan ID',
    placeholder: 'plan_abc123'
  },
  billingToggle: {
    type: ControlType.Boolean,
    title: 'Show Billing Toggle',
    defaultValue: true
  },
  showFeatures: {
    type: ControlType.Boolean,
    title: 'Show Features',
    defaultValue: true
  },
  currencyDisplay: {
    type: ControlType.Enum,
    title: 'Currency Display',
    defaultValue: 'symbol',
    options: ['symbol', 'code', 'name']
  },
  accentColor: {
    type: ControlType.Color,
    title: 'Accent Color',
    defaultValue: '#7B61FF'
  },
  cardBorderRadius: {
    type: ControlType.Number,
    title: 'Card Border Radius',
    defaultValue: 16,
    min: 0,
    max: 50
  }
})
