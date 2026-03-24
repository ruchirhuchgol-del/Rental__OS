import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { 
  CreditCard, 
  Shield, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle, 
  Lightbulb 
} from 'lucide-react'
import { CreditReport, RentPayment, CreditSubscription } from '@/types/dashboard'

interface CreditTabProps {
  creditReport: CreditReport | null
  rentPayments: RentPayment[]
  creditSubscription: CreditSubscription | null
  creditAnalysis: any
  setShowCreditEnroll: (show: boolean) => void
  fetchCreditReport: () => void
  formatCurrency: (amount: number) => string
  formatDate: (date: Date | string) => string
}

export function CreditTab({
  creditReport,
  rentPayments,
  creditSubscription,
  creditAnalysis,
  setShowCreditEnroll,
  fetchCreditReport,
  formatCurrency,
  formatDate
}: CreditTabProps) {
  
  const getScoreColor = (score: number) => {
    if (score >= 750) return 'text-green-600'
    if (score >= 700) return 'text-blue-600'
    if (score >= 650) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreProgress = (score: number) => {
    return ((score - 300) / (900 - 300)) * 100
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Credit Building</h2>
        {!creditSubscription && (
          <Button 
            className="bg-gradient-to-r from-indigo-600 to-purple-600"
            onClick={() => setShowCreditEnroll(true)}
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Enroll Now
          </Button>
        )}
      </div>

      {/* Credit Score Card */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            Your Credit Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          {creditReport?.score ? (
            <div className="text-center py-4">
              <p className={`text-6xl font-bold ${getScoreColor(creditReport.score)}`}>
                {creditReport.score}
              </p>
              <p className="text-lg text-slate-600 mt-2">{creditReport.scoreRange}</p>
              <Progress value={getScoreProgress(creditReport.score)} className="mt-4 h-2" />
              <p className="text-xs text-slate-400 mt-2">
                from {creditReport.bureau} • Updated {formatDate(creditReport.createdAt)}
              </p>
            </div>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">No credit score data available</p>
              <Button variant="outline" onClick={fetchCreditReport}>
                Fetch Credit Score
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Credit Building Status */}
      {creditSubscription && (
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-500" />
              <div>
                <p className="font-semibold text-slate-900">Credit Building Active</p>
                <p className="text-sm text-slate-500">
                  {creditSubscription.paymentsReported} payments reported • 
                  +{creditSubscription.scoreImprovement} points improvement
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rent Payment History */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Rent Payment History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rentPayments.length === 0 ? (
            <p className="text-center text-slate-500 py-4">No payment history yet</p>
          ) : (
            rentPayments.slice(0, 5).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    payment.status === 'on_time' ? 'bg-green-100' :
                    payment.status === 'late' ? 'bg-amber-100' : 'bg-red-100'
                  }`}>
                    {payment.status === 'on_time' ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : payment.status === 'late' ? (
                      <Clock className="w-5 h-5 text-amber-600" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{formatCurrency(payment.amount)}</p>
                    <p className="text-xs text-slate-500">{formatDate(payment.paymentDate)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant={payment.status === 'on_time' ? 'default' : 'destructive'}>
                    {payment.status.replace('_', ' ')}
                  </Badge>
                  {payment.reportedToBureau && (
                    <p className="text-xs text-green-600 mt-1">Reported to bureau</p>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Credit Analysis */}
      {creditAnalysis && (
        <Card className="bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Credit Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-green-600 mb-2">Positive Factors</p>
              {creditAnalysis.factors.positive.map((factor: string, i: number) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  {factor}
                </div>
              ))}
            </div>
            {creditAnalysis.factors.negative.length > 0 && (
              <div>
                <p className="text-sm font-medium text-red-600 mb-2">Areas to Improve</p>
                {creditAnalysis.factors.negative.map((factor: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                    <AlertCircle className="w-4 h-4 text-red-500" />
                    {factor}
                  </div>
                ))}
              </div>
            )}
            <Separator />
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Recommendations</p>
              {creditAnalysis.recommendations.map((rec: string, i: number) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  {rec}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
