'use client'

import { useState, useEffect, useRef } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Home as HomeIcon, 
  Receipt, 
  Building2, 
  CreditCard, 
  FileSignature, 
  Loader2 
} from 'lucide-react'

import { api } from '@/hooks/useApi'
import { formatCurrency, formatDate } from '@/lib/utils'

// Types
import { 
  User, 
  HomeSummary, 
  Member, 
  Expense, 
  Settlement, 
  AIInsight, 
  ParsedExpense, 
  ChatMessage,
  Landlord,
  Property,
  CreditReport,
  RentPayment,
  CreditSubscription,
  ESignDocument
} from '@/types/dashboard'

// Components
import { AuthScreen } from '@/components/auth/AuthScreen'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { BalanceCard } from '@/components/dashboard/BalanceCard'
import { AIInsights } from '@/components/dashboard/AIInsights'
import { QuickStats } from '@/components/dashboard/QuickStats'
import { RecentExpenses } from '@/components/dashboard/RecentExpenses'
import { BottomNavigation } from '@/components/dashboard/BottomNavigation'
import { AIChatOverlay } from '@/components/dashboard/AIChatOverlay'
import { NoHomeState } from '@/components/dashboard/NoHomeState'
import { ExpensesTab } from '@/components/dashboard/ExpensesTab'
import { LandlordTab } from '@/components/landlord/LandlordTab'
import { CreditTab } from '@/components/credit/CreditTab'
import { LegalTab } from '@/components/legal/LegalTab'

export default function RentalLivingOS() {
  // Auth State
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authStep, setAuthStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [name, setName] = useState('')
  const [devOtp, setDevOtp] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  
  // App State
  const [activeTab, setActiveTab] = useState('home')
  const [homes, setHomes] = useState<HomeSummary[]>([])
  const [currentHome, setCurrentHome] = useState<HomeSummary | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [loading, setLoading] = useState(false)
  
  // AI State
  const [showAIInput, setShowAIInput] = useState(false)
  const [aiInput, setAIInput] = useState('')
  const [aiLoading, setAILoading] = useState(false)
  const [parsedExpense, setParsedExpense] = useState<ParsedExpense | null>(null)
  const [insights, setInsights] = useState<AIInsight[]>([])
  const [showChat, setShowChat] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)
  
  // Form State
  const [showAddExpense, setShowAddExpense] = useState(false)
  const [showCreateHome, setShowCreateHome] = useState(false)
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseDescription, setExpenseDescription] = useState('')
  const [expenseCategory, setExpenseCategory] = useState('OTHERS')
  const [homeName, setHomeName] = useState('')
  const [joinCode, setJoinCode] = useState('')

  // Landlord Portal State
  const [landlord, setLandlord] = useState<Landlord | null>(null)
  const [properties, setProperties] = useState<Property[]>([])
  const [showLandlordSetup, setShowLandlordSetup] = useState(false)
  const [showAddProperty, setShowAddProperty] = useState(false)
  const [landlordStats, setLandlordStats] = useState<any>(null)
  
  // Credit Score State
  const [creditReport, setCreditReport] = useState<CreditReport | null>(null)
  const [creditAnalysis, setCreditAnalysis] = useState<any>(null)
  const [rentPayments, setRentPayments] = useState<RentPayment[]>([])
  const [creditSubscription, setCreditSubscription] = useState<CreditSubscription | null>(null)
  const [showCreditEnroll, setShowCreditEnroll] = useState(false)
  
  // E-Sign State
  const [esignDocuments, setEsignDocuments] = useState<ESignDocument[]>([])
  const [showCreateAgreement, setShowCreateAgreement] = useState(false)

  // Auth Functions
  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await api.get<User>('/api/auth/me')
      if (res.success && res.data) {
        setUser(res.data)
        fetchHomes(res.data.id)
        fetchLandlordData(res.data.id)
        fetchCreditData(res.data.id)
        fetchEsignDocuments(res.data.id)
      }
    } catch {
      setUser(null)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleSendOTP = async () => {
    if (!phone || phone.length !== 10) {
      setAuthError('Please enter a valid 10-digit phone number')
      return
    }
    setLoading(true)
    setAuthError(null)
    try {
      const res = await api.post('/api/auth/otp', { phone: `+91${phone}` })
      if (res.success) {
        setAuthStep('otp')
        if ((res as any).otp) setDevOtp((res as any).otp)
      } else {
        setAuthError(res.error?.message || 'Failed to send OTP')
      }
    } catch {
      setAuthError('Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      setAuthError('Please enter a valid 6-digit OTP')
      return
    }
    setLoading(true)
    setAuthError(null)
    try {
      const res = await api.post<{ user: User; isNewUser: boolean }>('/api/auth/verify', {
        phone: `+91${phone}`,
        otp,
        name: name || undefined,
      })
      if (res.success && res.data) {
        setUser(res.data.user)
        fetchHomes(res.data.user.id)
        fetchLandlordData(res.data.user.id)
        fetchCreditData(res.data.user.id)
      } else {
        setAuthError(res.error?.message || 'Invalid OTP')
      }
    } catch {
      setAuthError('Failed to verify OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await api.post('/api/auth/logout', {})
    setUser(null)
    setHomes([])
    setCurrentHome(null)
    setMembers([])
    setExpenses([])
    setLandlord(null)
    setProperties([])
  }

  const fetchHomes = async (userId: string) => {
    setLoading(true)
    try {
      const res = await api.get<HomeSummary[]>(`/api/homes?userId=${userId}`)
      if (res.success && res.data) {
        setHomes(res.data)
        if (res.data.length > 0) selectHome(res.data[0])
      }
    } catch (err) {
      console.error('Failed to fetch homes:', err)
    } finally {
      setLoading(false)
    }
  }

  const selectHome = async (home: HomeSummary) => {
    setCurrentHome(home)
    setLoading(true)
    try {
      const [membersRes, expensesRes, settlementsRes, insightsRes] = await Promise.all([
        api.get<{ members: Member[] }>(`/api/homes?userId=${user?.id}&homeId=${home.id}`),
        api.get<{ expenses: Expense[] }>(`/api/expenses?homeId=${home.id}`),
        api.get<{ transactions: Settlement[] }>(`/api/settlements?homeId=${home.id}&action=summary`),
        api.get<{ insights: AIInsight[] }>(`/api/ai/insights?homeId=${home.id}`),
      ])
      if (membersRes.success && membersRes.data) setMembers(membersRes.data.members || [])
      if (expensesRes.success && expensesRes.data) setExpenses(expensesRes.data.expenses || [])
      if (settlementsRes.success && settlementsRes.data) setSettlements(settlementsRes.data.transactions || [])
      if (insightsRes.success && insightsRes.data) setInsights(insightsRes.data.insights || [])
    } catch (err) {
      console.error('Failed to fetch home data:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchLandlordData = async (userId: string) => {
    try {
      const res = await api.get<{ landlord: Landlord; stats: any; isLandlord: boolean }>(`/api/landlord?userId=${userId}`)
      if (res.success && res.data) {
        setLandlord(res.data.landlord)
        setLandlordStats(res.data.stats)
        if (res.data.isLandlord) fetchProperties(res.data.landlord!.id)
      }
    } catch (err) {
      console.error('Failed to fetch landlord data:', err)
    }
  }

  const fetchProperties = async (landlordId: string) => {
    try {
      const res = await api.get<{ properties: Property[] }>(`/api/landlord/properties?landlordId=${landlordId}`)
      if (res.success && res.data) setProperties(res.data.properties || [])
    } catch (err) {
      console.error('Failed to fetch properties:', err)
    }
  }

  const fetchCreditData = async (userId: string) => {
    try {
      const [reportRes, historyRes, subRes] = await Promise.all([
        api.get<{ report: CreditReport; analysis: any }>(`/api/credit/report?userId=${userId}&action=latest`),
        api.get<{ history: RentPayment[] }>(`/api/credit/payment-history?userId=${userId}`),
        api.get<{ subscription: CreditSubscription }>(`/api/credit/subscription?userId=${userId}`),
      ])
      if (reportRes.success && reportRes.data) {
        setCreditReport(reportRes.data.report)
        setCreditAnalysis(reportRes.data.analysis)
      }
      if (historyRes.success && historyRes.data) setRentPayments(historyRes.data.history || [])
      if (subRes.success && subRes.data) setCreditSubscription(subRes.data.subscription)
    } catch (err) {
      console.error('Failed to fetch credit data:', err)
    }
  }

  const fetchEsignDocuments = async (userId: string) => {
    try {
      const res = await api.get<{ documents: ESignDocument[] }>(`/api/esign/documents?userId=${userId}`)
      if (res.success && res.data) setEsignDocuments(res.data.documents || [])
    } catch (err) {
      console.error('Failed to fetch e-sign documents:', err)
    }
  }

  const createHome = async () => {
    if (!homeName.trim()) return
    setLoading(true)
    try {
      const res = await api.post<HomeSummary>('/api/homes', { userId: user?.id, name: homeName })
      if (res.success && res.data) {
        setHomes([...homes, res.data])
        setCurrentHome(res.data)
        setShowCreateHome(false)
        setHomeName('')
      }
    } catch (err) {
      console.error('Failed to create home:', err)
    } finally {
      setLoading(false)
    }
  }

  const joinHome = async () => {
    if (!joinCode.trim()) return
    setLoading(true)
    try {
      const res = await api.patch('/api/homes', { userId: user?.id, action: 'join', inviteCode: joinCode })
      if (res.success) {
        fetchHomes(user!.id)
        setShowCreateHome(false)
        setJoinCode('')
      }
    } catch (err) {
      console.error('Failed to join home:', err)
    } finally {
      setLoading(false)
    }
  }

  const parseWithAI = async () => {
    if (!aiInput.trim()) return
    setAILoading(true)
    try {
      const res = await api.post<ParsedExpense>('/api/ai/parse', { text: aiInput })
      if (res.success && res.data) {
        setParsedExpense(res.data)
        // Convert integer cents from AI to decimal for the input field if necessary, 
        // or just keep it as is if AI returns decimal.
        // Assuming AI returns legacy decimal for now, we'll convert during submission.
        setExpenseAmount(res.data.amount.toString())
        setExpenseDescription(res.data.description)
        setExpenseCategory(res.data.category)
        setShowAIInput(false)
        setShowAddExpense(true)
      }
    } catch (err) {
      console.error('AI parse failed:', err)
    } finally {
      setAILoading(false)
    }
  }

  const sendChatMessage = async () => {
    if (!chatInput.trim() || !currentHome) return
    const userMessage = chatInput
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setChatInput('')
    setAILoading(true)
    try {
      const res = await api.post<{ response: string; action?: ChatMessage['action'] }>('/api/ai/chat', { message: userMessage, homeId: currentHome.id })
      if (res.success && res.data) {
        setChatMessages(prev => [...prev, { role: 'assistant', content: res.data!.response, action: res.data!.action }])
      }
    } catch (err) {
      console.error('Chat failed:', err)
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I had trouble processing that.' }])
    } finally {
      setAILoading(false)
    }
  }

  const handleChatAction = async (action: ChatMessage['action']) => {
    if (action?.type === 'add_expense' && action.data) {
      setParsedExpense(action.data)
      setExpenseAmount(action.data.amount.toString())
      setExpenseDescription(action.data.description)
      setExpenseCategory(action.data.category)
      setShowChat(false)
      setShowAddExpense(true)
    }
  }

  const addExpense = async () => {
    if (!expenseAmount || !expenseDescription || !currentHome) return
    setLoading(true)
    try {
      // 1. Transform decimal amount to integer cents
      const amountInCents = Math.round(parseFloat(expenseAmount) * 100)
      
      // 2. Calculate splits in integer cents to avoid frontend rounding issues
      const splitAmountInCents = Math.floor(amountInCents / members.length)
      const remainder = amountInCents % members.length

      const res = await api.post<Expense>('/api/expenses', {
        userId: user?.id,
        homeId: currentHome.id,
        amount: amountInCents, // SEND AS INTEGER CENTS
        description: expenseDescription,
        category: expenseCategory,
        splitType: 'EQUAL',
        // Distribute remainder to the first member to maintain precision
        splits: members.map((m, idx) => ({ 
          userId: m.user.id, 
          amount: splitAmountInCents + (idx === 0 ? remainder : 0) 
        })),
      })
      if (res.success) {
        setShowAddExpense(false)
        setExpenseAmount('')
        setExpenseDescription('')
        setParsedExpense(null)
        selectHome(currentHome)
      }
    } catch (err) {
      console.error('Failed to add expense:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchCreditReport = async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await api.post<{ report: CreditReport }>('/api/credit/report', { userId: user.id, bureau: 'CIBIL', consentGiven: true })
      if (res.success && res.data) setCreditReport(res.data.report)
    } catch (err) {
      console.error('Failed to fetch credit report:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (!user) {
    return (
      <AuthScreen 
        authStep={authStep} setAuthStep={setAuthStep} 
        phone={phone} setPhone={setPhone} 
        otp={otp} setOtp={setOtp} 
        name={name} setName={setName} 
        devOtp={devOtp} setDevOtp={setDevOtp} 
        authError={authError} setAuthError={setAuthError} 
        loading={loading} handleSendOTP={handleSendOTP} handleVerifyOTP={handleVerifyOTP} 
      />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-24">
      <DashboardHeader user={user} currentHome={currentHome} setShowChat={setShowChat} handleLogout={handleLogout} />

      <main className="max-w-2xl mx-auto px-4 py-6">
        {homes.length === 0 && (
          <NoHomeState 
            showCreateHome={showCreateHome} setShowCreateHome={setShowCreateHome} 
            homeName={homeName} setHomeName={setHomeName} 
            joinCode={joinCode} setJoinCode={setJoinCode} 
            createHome={createHome} joinHome={joinHome} loading={loading} 
          />
        )}

        {currentHome && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-4">
              <TabsTrigger value="home" className="text-xs px-2"><HomeIcon className="w-4 h-4 mr-1" /> Home</TabsTrigger>
              <TabsTrigger value="landlord" className="text-xs px-2"><Building2 className="w-4 h-4 mr-1" /> Landlord</TabsTrigger>
              <TabsTrigger value="credit" className="text-xs px-2"><CreditCard className="w-4 h-4 mr-1" /> Credit</TabsTrigger>
              <TabsTrigger value="legal" className="text-xs px-2"><FileSignature className="w-4 h-4 mr-1" /> Legal</TabsTrigger>
              <TabsTrigger value="expenses" className="text-xs px-2"><Receipt className="w-4 h-4 mr-1" /> Expenses</TabsTrigger>
            </TabsList>

            <TabsContent value="home" className="space-y-6">
              <BalanceCard currentHome={currentHome} formatCurrency={formatCurrency} />
              <AIInsights insights={insights} />
              <QuickStats totalExpenses={currentHome.totalExpenses} memberCount={members.length} formatCurrency={formatCurrency} />
              <RecentExpenses expenses={expenses} formatCurrency={formatCurrency} />
            </TabsContent>

            <TabsContent value="landlord">
              <LandlordTab 
                landlord={landlord} properties={properties} landlordStats={landlordStats} 
                setShowLandlordSetup={setShowLandlordSetup} setShowAddProperty={setShowAddProperty} formatCurrency={formatCurrency} 
              />
            </TabsContent>

            <TabsContent value="credit">
              <CreditTab 
                creditReport={creditReport} rentPayments={rentPayments} creditSubscription={creditSubscription} creditAnalysis={creditAnalysis} 
                setShowCreditEnroll={setShowCreditEnroll} fetchCreditReport={fetchCreditReport} formatCurrency={formatCurrency} formatDate={formatDate} 
              />
            </TabsContent>

            <TabsContent value="legal">
              <LegalTab esignDocuments={esignDocuments} setShowCreateAgreement={setShowCreateAgreement} formatDate={formatDate} />
            </TabsContent>

            <TabsContent value="expenses">
              <ExpensesTab 
                expenses={expenses} showAIInput={showAIInput} setShowAIInput={setShowAIInput} 
                aiInput={aiInput} setAIInput={setAIInput} aiLoading={aiLoading} parseWithAI={parseWithAI} 
                showAddExpense={showAddExpense} setShowAddExpense={setShowAddExpense} 
                parsedExpense={parsedExpense} expenseAmount={expenseAmount} setExpenseAmount={setExpenseAmount} 
                expenseDescription={expenseDescription} setExpenseDescription={setExpenseDescription} 
                expenseCategory={expenseCategory} setExpenseCategory={setExpenseCategory} 
                addExpense={addExpense} loading={loading} formatCurrency={formatCurrency} formatDate={formatDate} 
              />
            </TabsContent>
          </Tabs>
        )}
      </main>

      <AIChatOverlay 
        showChat={showChat} setShowChat={setShowChat} chatMessages={chatMessages} 
        chatInput={chatInput} setChatInput={setChatInput} sendChatMessage={sendChatMessage} 
        aiLoading={aiLoading} handleChatAction={handleChatAction} chatEndRef={chatEndRef} 
      />

      <BottomNavigation activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
