import { 
  AlertTriangle, 
  Lightbulb, 
  Target, 
  TrendingUp 
} from 'lucide-react'
import React from 'react'

export const categoryColors: Record<string, string> = {
  GROCERIES: 'bg-green-500',
  UTILITIES: 'bg-blue-500',
  RENT: 'bg-purple-500',
  DINING: 'bg-orange-500',
  INTERNET: 'bg-cyan-500',
  ELECTRICITY: 'bg-yellow-500',
  REPAIRS: 'bg-red-500',
  OTHERS: 'bg-gray-500',
}

export const insightIcons: Record<string, React.ReactNode> = {
  warning: <AlertTriangle className="w-5 h-5 text-amber-500" />,
  tip: <Lightbulb className="w-5 h-5 text-blue-500" />,
  achievement: <Target className="w-5 h-5 text-green-500" />,
  prediction: <TrendingUp className="w-5 h-5 text-purple-500" />,
}
