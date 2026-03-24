import { Card, CardContent } from '@/components/ui/card'
import { Receipt, Users } from 'lucide-react'

interface QuickStatsProps {
  totalExpenses: number
  memberCount: number
  formatCurrency: (amount: number) => string
}

export function QuickStats({ totalExpenses, memberCount, formatCurrency }: QuickStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Card className="bg-white shadow-sm">
        <CardContent className="pt-4">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <Receipt className="w-4 h-4" />
            <span className="text-xs uppercase tracking-wide">This Month</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalExpenses)}</p>
        </CardContent>
      </Card>
      <Card className="bg-white shadow-sm">
        <CardContent className="pt-4">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <Users className="w-4 h-4" />
            <span className="text-xs uppercase tracking-wide">Members</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{memberCount}</p>
        </CardContent>
      </Card>
    </div>
  )
}
