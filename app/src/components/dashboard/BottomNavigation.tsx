import { Button } from '@/components/ui/button'
import { 
  Home, 
  Building2, 
  CreditCard, 
  FileSignature, 
  Receipt 
} from 'lucide-react'

interface BottomNavigationProps {
  activeTab: string
  setActiveTab: (tab: string) => void
}

export function BottomNavigation({ activeTab, setActiveTab }: BottomNavigationProps) {
  const navItems = [
    { tab: 'home', icon: Home, label: 'Home' },
    { tab: 'landlord', icon: Building2, label: 'Landlord' },
    { tab: 'credit', icon: CreditCard, label: 'Credit' },
    { tab: 'legal', icon: FileSignature, label: 'Legal' },
    { tab: 'expenses', icon: Receipt, label: 'Expenses' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200 z-40">
      <div className="max-w-2xl mx-auto px-4 py-2 flex justify-around">
        {navItems.map(({ tab, icon: Icon, label }) => (
          <Button
            key={tab}
            variant="ghost"
            className={`flex flex-col items-center py-2 px-3 h-auto ${activeTab === tab ? 'text-indigo-600' : 'text-slate-500'}`}
            onClick={() => setActiveTab(tab)}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] mt-1 font-medium">{label}</span>
          </Button>
        ))}
      </div>
    </nav>
  )
}
