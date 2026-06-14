import React from 'react'
import { useAuthStore } from '../shared/auth-store'
import { addPropertyControls, ControlType } from 'framer'

interface MyProfileCardProps {
  layout?: 'vertical' | 'horizontal'
  showMemberSince?: boolean
  showActivePlans?: boolean
  backgroundColor?: string
}

export default function MyProfileCard({
  layout = 'vertical',
  showMemberSince = true,
  showActivePlans = true,
  backgroundColor = '#ffffff'
}: MyProfileCardProps) {
  const { user, clearUser, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div
        className="p-6 rounded-2xl shadow-sm border border-gray-100 animate-pulse"
        style={{ backgroundColor }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 bg-gray-200 rounded-full" />
          <div className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 rounded" />
            <div className="h-3 w-24 bg-gray-200 rounded" />
          </div>
        </div>
        <div className="h-3 w-48 bg-gray-200 rounded mb-4" />
        <div className="space-y-2 mb-4">
          <div className="h-8 w-full bg-gray-200 rounded-lg" />
          <div className="h-8 w-full bg-gray-200 rounded-lg" />
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div
      className={`p-6 rounded-2xl shadow-sm border border-gray-100 ${
        layout === 'horizontal' ? 'flex items-start gap-6' : ''
      }`}
      style={{ backgroundColor }}
    >
      <div className="flex-shrink-0">
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.username}
            className="w-20 h-20 rounded-full object-cover"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-purple-500 flex items-center justify-center text-white text-2xl font-bold">
            {user.username.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1">
        <div className="mb-4">
          <h3 className="text-xl font-bold text-gray-900">{user.username}</h3>
          <p className="text-gray-500">{user.email}</p>
        </div>

        {showMemberSince && (
          <p className="text-sm text-gray-400 mb-4">
            Member since {new Date().toLocaleDateString()}
          </p>
        )}

        {showActivePlans && user.activeMemberships.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              Active Plans
            </h4>
            <div className="flex flex-wrap gap-2">
              {user.activeMemberships.map((membership) => (
                <span
                  key={membership.id}
                  className="px-3 py-1 text-xs font-medium text-purple-700 bg-purple-100 rounded-full"
                >
                  Plan {membership.productId}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <a
            href="https://whop.com/settings/subscriptions"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-sm font-semibold text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-50 transition-colors"
          >
            Manage Subscription
          </a>
          <button
            onClick={clearUser}
            className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}

addPropertyControls(MyProfileCard, {
  layout: {
    type: ControlType.Enum,
    title: 'Layout',
    defaultValue: 'vertical',
    options: ['vertical', 'horizontal']
  },
  showMemberSince: {
    type: ControlType.Boolean,
    title: 'Show Member Since',
    defaultValue: true
  },
  showActivePlans: {
    type: ControlType.Boolean,
    title: 'Show Active Plans',
    defaultValue: true
  },
  backgroundColor: {
    type: ControlType.Color,
    title: 'Background',
    defaultValue: '#ffffff'
  }
})
