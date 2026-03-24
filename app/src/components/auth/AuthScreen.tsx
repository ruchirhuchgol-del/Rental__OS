import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Home as HomeIcon, Loader2 } from 'lucide-react'

interface AuthScreenProps {
  authStep: 'phone' | 'otp'
  setAuthStep: (step: 'phone' | 'otp') => void
  phone: string
  setPhone: (phone: string) => void
  otp: string
  setOtp: (otp: string) => void
  name: string
  setName: (name: string) => void
  devOtp: string | null
  setDevOtp: (otp: string | null) => void
  authError: string | null
  setAuthError: (error: string | null) => void
  loading: boolean
  handleSendOTP: () => void
  handleVerifyOTP: () => void
}

export function AuthScreen({
  authStep,
  setAuthStep,
  phone,
  setPhone,
  otp,
  setOtp,
  name,
  setName,
  devOtp,
  setDevOtp,
  authError,
  setAuthError,
  loading,
  handleSendOTP,
  handleVerifyOTP
}: AuthScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-600 to-purple-700 p-4">
      <Card className="w-full max-w-md bg-white/95 backdrop-blur-xl shadow-2xl">
        <CardHeader className="text-center pb-2">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <HomeIcon className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl">Rental Living OS</CardTitle>
          <CardDescription>
            {authStep === 'phone' 
              ? 'Enter your phone number to continue' 
              : 'Enter the OTP sent to your phone'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {authError}
            </div>
          )}

          {authStep === 'phone' ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 bg-slate-100 rounded-xl text-slate-600">+91</span>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="flex-1"
                  />
                </div>
              </div>
              <Button 
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
                onClick={handleSendOTP}
                disabled={loading || phone.length !== 10}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send OTP'}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="otp">Enter 6-digit OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="text-center text-2xl tracking-widest"
                />
                {devOtp && (
                  <p className="text-xs text-center text-amber-600 bg-amber-50 p-2 rounded-lg">
                    Dev Mode - OTP: <strong>{devOtp}</strong>
                  </p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="name">Your Name (optional)</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <Button 
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
                onClick={handleVerifyOTP}
                disabled={loading || otp.length !== 6}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify & Login'}
              </Button>
              
              <Button 
                variant="ghost" 
                className="w-full"
                onClick={() => { setAuthStep('phone'); setOtp(''); setDevOtp(null); }}
              >
                Change Phone Number
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
