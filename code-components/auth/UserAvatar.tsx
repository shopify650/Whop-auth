import React, { useState, useRef, useEffect } from 'react'
import { useAuthStore } from '../shared/auth-store'
import { addPropertyControls, ControlType } from 'framer'

interface UserAvatarProps {
  size?: number
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function UserAvatar({ size = 40 }: UserAvatarProps) {
  const { user, clearUser } = useAuthStore()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!user) return null

  const handleSignOut = () => {
    clearUser()
    setIsDropdownOpen(false)
    setShowConfirm(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.username}
            className="object-cover cursor-pointer hover:opacity-90 transition-opacity"
            style={{ width: size, height: size, borderRadius: '50%' }}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          />
        ) : (
          <div
            className="flex items-center justify-center bg-purple-500 text-white font-semibold cursor-pointer hover:opacity-90 transition-opacity"
            style={{ width: size, height: size, borderRadius: '50%' }}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            {getInitials(user.username)}
          </div>
        )}
        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
      </div>

      {isDropdownOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden transition-all duration-200 ease-out transform origin-top-right">
          {!showConfirm ? (
            <>
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="font-semibold text-gray-900">{user.username}</p>
                <p className="text-sm text-gray-500 truncate">{user.email}</p>
              </div>
              <div className="py-2">
                <a
                  href="https://whop.com/me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  My Profile
                </a>
                <a
                  href="https://whop.com/settings/subscriptions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Manage Subscription
                </a>
              </div>
              <div className="border-t border-gray-100">
                <button
                  onClick={() => setShowConfirm(true)}
                  className="w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 text-left"
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="p-4">
              <p className="text-sm text-gray-600 mb-4">
                Are you sure you want to sign out?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex-1 px-3 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

addPropertyControls(UserAvatar, {
  size: {
    type: ControlType.Number,
    title: 'Size',
    defaultValue: 40,
    min: 20,
    max: 100
  }
})
