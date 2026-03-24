import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Hash, Plus } from 'lucide-react'

interface NoHomeStateProps {
  showCreateHome: boolean
  setShowCreateHome: (show: boolean) => void
  homeName: string
  setHomeName: (name: string) => void
  joinCode: string
  setJoinCode: (code: string) => void
  createHome: () => void
  joinHome: () => void
  loading: boolean
}

export function NoHomeState({
  showCreateHome,
  setShowCreateHome,
  homeName,
  setHomeName,
  joinCode,
  setJoinCode,
  createHome,
  joinHome,
  loading
}: NoHomeStateProps) {
  return (
    <Card className="bg-white shadow-sm">
      <CardHeader className="text-center">
        <CardTitle>Welcome to Rental Living OS!</CardTitle>
        <CardDescription>Create a new home or join an existing one</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {showCreateHome ? (
          <>
            <Tabs defaultValue="create" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="create">Create</TabsTrigger>
                <TabsTrigger value="join">Join</TabsTrigger>
              </TabsList>
              <TabsContent value="create" className="space-y-4">
                <div className="space-y-2">
                  <Label>Home Name</Label>
                  <Input 
                    placeholder="e.g., Koramangala PG" 
                    value={homeName}
                    onChange={(e) => setHomeName(e.target.value)}
                  />
                </div>
                <Button 
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
                  onClick={createHome}
                  disabled={loading || !homeName.trim()}
                >
                  Create Home
                </Button>
              </TabsContent>
              <TabsContent value="join" className="space-y-4">
                <div className="space-y-2">
                  <Label>Invite Code</Label>
                  <div className="flex gap-2">
                    <Hash className="w-5 h-5 text-slate-400 self-center" />
                    <Input 
                      placeholder="Enter invite code" 
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                    />
                  </div>
                </div>
                <Button 
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-700"
                  onClick={joinHome}
                  disabled={loading || !joinCode.trim()}
                >
                  Join Home
                </Button>
              </TabsContent>
            </Tabs>
            <Button variant="ghost" className="w-full" onClick={() => setShowCreateHome(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button 
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
            onClick={() => setShowCreateHome(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create or Join Home
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
