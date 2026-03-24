import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Sparkles } from 'lucide-react'
import { AIInsight } from '@/types/dashboard'
import { insightIcons } from '@/lib/constants'

interface AIInsightsProps {
  insights: AIInsight[]
}

export function AIInsights({ insights }: AIInsightsProps) {
  if (insights.length === 0) return null;

  return (
    <Card className="bg-white shadow-sm border-l-4 border-indigo-500">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          AI Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {insights.slice(0, 3).map((insight, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
            {insightIcons[insight.type]}
            <div>
              <p className="font-medium text-slate-900">{insight.title}</p>
              <p className="text-sm text-slate-600">{insight.message}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
