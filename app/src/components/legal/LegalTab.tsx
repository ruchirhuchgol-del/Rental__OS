import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { 
  FileText, 
  PenTool, 
  FileSignature, 
  CheckCircle, 
  Clock, 
  Banknote, 
  Lightbulb 
} from 'lucide-react'
import { ESignDocument } from '@/types/dashboard'

interface LegalTabProps {
  esignDocuments: ESignDocument[]
  setShowCreateAgreement: (show: boolean) => void
  formatDate: (date: Date | string) => string
}

export function LegalTab({
  esignDocuments,
  setShowCreateAgreement,
  formatDate
}: LegalTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Legal Documents</h2>
        <Button 
          className="bg-gradient-to-r from-indigo-600 to-purple-600"
          onClick={() => setShowCreateAgreement(true)}
        >
          <PenTool className="w-4 h-4 mr-2" />
          Create Agreement
        </Button>
      </div>

      {/* E-Sign Documents */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Documents & Agreements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {esignDocuments.length === 0 ? (
            <div className="text-center py-8">
              <FileSignature className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No documents yet</p>
              <p className="text-sm text-slate-400 mt-1">Create your first rent agreement with e-sign</p>
            </div>
          ) : (
            esignDocuments.map((doc) => (
              <div key={doc.id} className="p-4 bg-slate-50 rounded-xl">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{doc.title}</h3>
                      <p className="text-xs text-slate-500">{formatDate(doc.createdAt)}</p>
                    </div>
                  </div>
                  <Badge variant={
                    doc.status === 'COMPLETED' ? 'default' :
                    doc.status === 'PENDING_SIGNATURES' ? 'secondary' :
                    'outline'
                  }>
                    {doc.status.replace('_', ' ')}
                  </Badge>
                </div>
                
                {/* Signers */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {doc.signatures.map((sig) => (
                    <div key={sig.id} className="flex items-center gap-2 px-3 py-1 bg-white rounded-full text-sm">
                      <Avatar className="w-5 h-5">
                        <AvatarFallback className="text-xs">{sig.signerName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-slate-600">{sig.signerName}</span>
                      {sig.status === 'signed' ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Stamp Duty Info */}
      <Card className="bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Banknote className="w-8 h-8 text-amber-600" />
            <div>
              <p className="font-semibold text-slate-900">Stamp Duty</p>
              <p className="text-sm text-slate-500">
                e-Stamp paper available for ₹100-₹200 depending on state
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legal Templates */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Available Templates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {['Rent Agreement', 'Leave & License', 'Addendum', 'Eviction Notice'].map((template, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-slate-400" />
                <span className="text-sm text-slate-700">{template}</span>
              </div>
              <Button variant="ghost" size="sm">Use</Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
