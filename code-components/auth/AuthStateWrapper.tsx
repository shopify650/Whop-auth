import React from 'react'
import { useAuthStore } from '../shared/auth-store'
import { addPropertyControls, ControlType } from 'framer'
import SignInWithWhop from './SignInWithWhop'
import UserAvatar from './UserAvatar'

interface AuthStateWrapperProps {
  showLoginButton?: boolean
  showAvatar?: boolean
  showUsername?: boolean
  showLogoutButton?: boolean
  avatarSize?: number
  avatarBorderRadius?: number
  logoutText?: string
}

export default function AuthStateWrapper({
  showLoginButton = true,
  showAvatar = true,
  showUsername = true,
  showLogoutButton = true,
  avatarSize = 40,
  avatarBorderRadius = 50,
  logoutText = 'Sign out'
}: AuthStateWrapperProps) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div
          className="bg-gray-200 animate-pulse"
          style={{
            width: avatarSize,
            height: avatarSize,
            borderRadius: `${avatarBorderRadius}%`
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      {!isAuthenticated && showLoginButton && (
        <div className="transition-opacity duration-300 opacity-100">
          <SignInWithWhop />
        </div>
      )}
      {isAuthenticated && (
        <div className="flex items-center gap-3 transition-opacity duration-300 opacity-100">
          {showAvatar && <UserAvatar size={avatarSize} />}
          {showUsername && (
            <span className="font-medium text-gray-700">
              {useAuthStore.getState().user?.username}
            </span>
          )}
          {showLogoutButton && (
            <button
              onClick={() => useAuthStore.getState().clearUser()}
              className="px-3 py-1 text-sm text-gray-600 hover:text-red-600 transition-colors"
            >
              {logoutText}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

addPropertyControls(AuthStateWrapper, {
  showLoginButton: {
    type: ControlType.Boolean,
    title: 'Show Login',
    defaultValue: true
  },
  showAvatar: {
    type: ControlType.Boolean,
    title: 'Show Avatar',
    defaultValue: true
  },
  showUsername: {
    type: ControlType.Boolean,
    title: 'Show Username',
    defaultValue: true
  },
  showLogoutButton: {
    type: ControlType.Boolean,
    title: 'Show Logout',
    defaultValue: true
  },
  avatarSize: {
    type: ControlType.Number,
    title: 'Avatar Size',
    defaultValue: 40,
    min: 20,
    max: 100
  },
  avatarBorderRadius: {
    type: ControlType.Number,
    title: 'Avatar Border Radius',
    defaultValue: 50,
    min: 0,
    max: 50
  },
  logoutText: {
    type: ControlType.String,
    title: 'Logout Text',
    defaultValue: 'Sign out'
  }
})
