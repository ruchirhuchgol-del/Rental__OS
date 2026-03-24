import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Sparkles, 
  X, 
  MessageCircle, 
  Loader2, 
  Send 
} from 'lucide-react'
import { ChatMessage } from '@/types/dashboard'
import React from 'react'

interface AIChatOverlayProps {
  showChat: boolean
  setShowChat: (show: boolean) => void
  chatMessages: ChatMessage[]
  chatInput: string
  setChatInput: (input: string) => void
  sendChatMessage: () => void
  aiLoading: boolean
  handleChatAction: (action: ChatMessage['action']) => void
  chatEndRef: React.RefObject<HTMLDivElement>
}

export function AIChatOverlay({
  showChat,
  setShowChat,
  chatMessages,
  chatInput,
  setChatInput,
  sendChatMessage,
  aiLoading,
  handleChatAction,
  chatEndRef
}: AIChatOverlayProps) {
  if (!showChat) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <Card className="w-full max-w-md max-h-[80vh] flex flex-col bg-white shadow-2xl">
        <CardHeader className="flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            AI Assistant
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={() => setShowChat(false)}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto space-y-4 max-h-96">
          {chatMessages.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p>Ask me anything about your expenses!</p>
            </div>
          )}
          {chatMessages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3 rounded-xl ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-slate-100 text-slate-700'
              }`}>
                <p className="text-sm">{msg.content}</p>
                {msg.action && (
                  <Button 
                    size="sm" 
                    variant="secondary"
                    className="mt-2"
                    onClick={() => handleChatAction(msg.action)}
                  >
                    Add Expense
                  </Button>
                )}
              </div>
            </div>
          ))}
          {aiLoading && (
            <div className="flex justify-start">
              <div className="p-3 rounded-xl bg-slate-100">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </CardContent>
        <CardFooter className="border-t pt-4">
          <div className="flex gap-2 w-full">
            <Input 
              placeholder="Ask about expenses..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
            />
            <Button onClick={sendChatMessage} disabled={aiLoading}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
