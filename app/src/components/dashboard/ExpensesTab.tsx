import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Receipt, 
  Plus, 
  Wand2, 
  Sparkles, 
  Loader2 
} from 'lucide-react'
import { Expense, ParsedExpense } from '@/types/dashboard'
import { categoryColors } from '@/lib/constants'

interface ExpensesTabProps {
  expenses: Expense[]
  showAIInput: boolean
  setShowAIInput: (show: boolean) => void
  aiInput: string
  setAIInput: (input: string) => void
  aiLoading: boolean
  parseWithAI: () => void
  showAddExpense: boolean
  setShowAddExpense: (show: boolean) => void
  parsedExpense: ParsedExpense | null
  expenseAmount: string
  setExpenseAmount: (amount: string) => void
  expenseDescription: string
  setExpenseDescription: (desc: string) => void
  expenseCategory: string
  setExpenseCategory: (cat: string) => void
  addExpense: () => void
  loading: boolean
  formatCurrency: (amount: number) => string
  formatDate: (date: Date | string) => string
}

export function ExpensesTab({
  expenses,
  showAIInput,
  setShowAIInput,
  aiInput,
  setAIInput,
  aiLoading,
  parseWithAI,
  showAddExpense,
  setShowAddExpense,
  parsedExpense,
  expenseAmount,
  setExpenseAmount,
  expenseDescription,
  setExpenseDescription,
  expenseCategory,
  setExpenseCategory,
  addExpense,
  loading,
  formatCurrency,
  formatDate
}: ExpensesTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Expenses</h2>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => setShowAIInput(true)}
          >
            <Wand2 className="w-4 h-4 mr-2" />
            AI Add
          </Button>
          <Button 
            className="bg-gradient-to-r from-indigo-600 to-purple-600"
            onClick={() => setShowAddExpense(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>
      </div>

      {/* AI Input */}
      {showAIInput && (
        <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-indigo-600" />
              AI Expense Entry
            </CardTitle>
            <CardDescription>Describe your expense in natural language</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="e.g., 'paid 500 for electricity bill' or 'bought groceries for 2000 rupees'"
              value={aiInput}
              onChange={(e) => setAIInput(e.target.value)}
              className="min-h-24"
            />
            <div className="flex gap-2">
              <Button 
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600"
                onClick={parseWithAI}
                disabled={aiLoading || !aiInput.trim()}
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Parse with AI
              </Button>
              <Button variant="outline" onClick={() => { setShowAIInput(false); setAIInput(''); }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Expense Form */}
      {showAddExpense && (
        <Card className="bg-white shadow-lg border-indigo-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {parsedExpense && <Sparkles className="w-5 h-5 text-indigo-600" />}
              {parsedExpense ? 'AI Parsed Expense' : 'Add New Expense'}
            </CardTitle>
            {parsedExpense && (
              <CardDescription>
                Confidence: {Math.round(parsedExpense.confidence * 100)}%
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-4">
              <Label className="text-xs uppercase tracking-wide text-slate-500">Amount</Label>
              <div className="flex items-center justify-center gap-1 mt-2">
                <span className="text-4xl font-bold text-indigo-600">₹</span>
                <Input 
                  type="number" 
                  className="text-5xl font-bold w-40 text-center border-0 bg-transparent focus-visible:ring-0"
                  placeholder="0"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input 
                placeholder="e.g., Electricity Bill" 
                value={expenseDescription}
                onChange={(e) => setExpenseDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <div className="flex gap-2 flex-wrap">
                {['GROCERIES', 'UTILITIES', 'RENT', 'DINING', 'ELECTRICITY', 'INTERNET', 'REPAIRS', 'OTHERS'].map((cat) => (
                  <Badge 
                    key={cat} 
                    variant={expenseCategory === cat ? 'default' : 'outline'}
                    className="cursor-pointer hover:bg-indigo-50"
                    onClick={() => setExpenseCategory(cat)}
                  >
                    {cat.charAt(0) + cat.slice(1).toLowerCase()}
                  </Badge>
                ))}
              </div>
            </div>
            <Button 
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
              onClick={addExpense}
              disabled={loading || !expenseAmount || !expenseDescription}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Expense'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Expense List */}
      <div className="space-y-3">
        {expenses.length === 0 ? (
          <Card className="bg-white shadow-sm">
            <CardContent className="py-8 text-center text-slate-500">
              No expenses yet. Add your first expense!
            </CardContent>
          </Card>
        ) : (
          expenses.map((expense) => (
            <Card key={expense.id} className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl ${categoryColors[expense.category] || 'bg-gray-500'} flex items-center justify-center`}>
                      <Receipt className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{expense.description}</h3>
                      <p className="text-sm text-slate-500">
                        Paid by <span className="font-medium">{expense.creator.name || 'User'}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">{formatDate(expense.expenseDate)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">{formatCurrency(expense.amount)}</p>
                    <Badge variant="secondary" className="mt-1">
                      {expense.category}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
