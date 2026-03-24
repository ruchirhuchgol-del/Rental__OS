import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Receipt } from 'lucide-react'
import { Expense } from '@/types/dashboard'
import { categoryColors } from '@/lib/constants'

interface RecentExpensesProps {
  expenses: Expense[]
  formatCurrency: (amount: number) => string
}

export function RecentExpenses({ expenses, formatCurrency }: RecentExpensesProps) {
  return (
    <Card className="bg-white shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Recent Expenses</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {expenses.length === 0 ? (
          <p className="text-center text-slate-500 py-4">No expenses yet. Add your first expense!</p>
        ) : (
          expenses.slice(0, 5).map((expense) => (
            <div key={expense.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${categoryColors[expense.category] || 'bg-gray-500'} flex items-center justify-center`}>
                  <Receipt className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">{expense.description}</p>
                  <p className="text-xs text-slate-500">by {expense.creator.name || 'User'}</p>
                </div>
              </div>
              <p className="font-bold text-slate-900">{formatCurrency(expense.amount)}</p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
