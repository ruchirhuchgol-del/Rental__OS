import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { HomeSummary } from '@/types/dashboard'

interface BalanceCardProps {
  currentHome: HomeSummary
  formatCurrency: (amount: number) => string
}

export function BalanceCard({ currentHome, formatCurrency }: BalanceCardProps) {
  return (
    <Card className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white border-0 shadow-xl shadow-indigo-200">
      <CardHeader className="pb-2">
        <CardDescription className="text-indigo-100">Your Balance</CardDescription>
        <CardTitle className="text-4xl font-bold">
          {currentHome.userBalance >= 0 ? '+' : ''}
          {formatCurrency(currentHome.userBalance)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2 text-indigo-100">
          {currentHome.userBalance >= 0 ? (
            <>
              <ArrowUpRight className="w-4 h-4" />
              <span className="text-sm">You are owed this amount</span>
            </>
          ) : (
            <>
              <ArrowDownLeft className="w-4 h-4" />
              <span className="text-sm">You owe this amount</span>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
