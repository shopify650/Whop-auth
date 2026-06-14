import React from 'react'
import { addPropertyControls, ControlType } from 'framer'
import { useAuthStore } from '../shared/auth-store'

interface MembershipBadgeProps {
  style?: 'pill' | 'card' | 'minimal'
  showRenewalDate?: boolean
  showStatus?: boolean
  backgroundColor?: string
  textColor?: string
}

export default function MembershipBadge({
  style = 'pill',
  showRenewalDate = true,
  showStatus = true,
  backgroundColor = '#7B61FF',
  textColor = '#ffffff'
}: MembershipBadgeProps) {
  const { user } = useAuthStore()

  if (!user || user.activeMemberships.length === 0) {
    return null
  }

  const membership = user.activeMemberships[0]

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (style === 'minimal') {
    return (
      <span 
        className="px-3 py-1 text-sm font-medium rounded-full"
        style={{ backgroundColor, color: textColor }}
      >
        Member
      </span>
    )
  }

  if (style === 'card') {
    return (
      <div 
        className="p-6 rounded-2xl shadow-lg"
        style={{ backgroundColor, color: textColor }}
      >
        <div className="flex items-center gap-4">
          <div className="text-4xl">✨</div>
          <div>
            <h3 className="text-xl font-bold">Active Membership</h3>
            {showStatus && (
              <p className="text-sm opacity-90 mt-1">
                Status: <span className="font-semibold">{membership.status}</span>
              </p>
            )}
            {showRenewalDate && (
              <p className="text-sm opacity-90 mt-1">
                Renews: {formatDate(membership.expiresAt)}
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span 
        className="px-4 py-2 text-sm font-semibold rounded-full"
        style={{ backgroundColor, color: textColor }}
      >
        {showStatus ? membership.status : 'Member'}
      </span>
      {showRenewalDate && (
        <span className="text-sm text-gray-600">
          Renews {formatDate(membership.expiresAt)}
        </span>
      )}
    </div>
  )
}

addPropertyControls(MembershipBadge, {
  style: {
    type: ControlType.Enum,
    title: 'Style',
    defaultValue: 'pill',
    options: ['pill', 'card', 'minimal']
  },
  showRenewalDate: {
    type: ControlType.Boolean,
    title: 'Show Renewal Date',
    defaultValue: true
  },
  showStatus: {
    type: ControlType.Boolean,
    title: 'Show Status',
    defaultValue: true
  },
  backgroundColor: {
    type: ControlType.Color,
    title: 'Background Color',
    defaultValue: '#7B61FF'
  },
  textColor: {
    type: ControlType.Color,
    title: 'Text Color',
    defaultValue: '#ffffff'
  }
})
