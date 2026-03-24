import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Sparkles, LogOut } from 'lucide-react'
import { User, HomeSummary } from '@/types/dashboard'

interface DashboardHeaderProps {
  user: User
  currentHome: HomeSummary | null
  setShowChat: (show: boolean) => void
  handleLogout: () => void
}

export function DashboardHeader({ 
  user, 
  currentHome, 
  setShowChat, 
  handleLogout 
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
      <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 bg-gradient-to-br from-indigo-500 to-purple-600">
            <AvatarFallback className="text-white font-bold">
              {user.name?.charAt(0) || user.phone?.slice(-2) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-bold text-lg text-slate-900">Rental Living OS</h1>
            <p className="text-xs text-slate-500">{currentHome?.name || 'No home selected'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setShowChat(true)} className="relative">
            <Sparkles className="w-5 h-5 text-indigo-600" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="w-5 h-5 text-slate-600" />
          </Button>
        </div>
      </div>
    </header>
  )
}
