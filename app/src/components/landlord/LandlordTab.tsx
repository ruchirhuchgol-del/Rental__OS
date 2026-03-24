import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Building2, 
  Plus, 
  Home, 
  Users, 
  Banknote, 
  PieChart, 
  CheckCircle, 
  AlertCircle 
} from 'lucide-react'
import { Landlord, Property } from '@/types/dashboard'

interface LandlordTabProps {
  landlord: Landlord | null
  properties: Property[]
  landlordStats: any
  setShowLandlordSetup: (show: boolean) => void
  setShowAddProperty: (show: boolean) => void
  formatCurrency: (amount: number) => string
}

export function LandlordTab({
  landlord,
  properties,
  landlordStats,
  setShowLandlordSetup,
  setShowAddProperty,
  formatCurrency
}: LandlordTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Landlord Portal</h2>
        {!landlord && (
          <Button 
            className="bg-gradient-to-r from-indigo-600 to-purple-600"
            onClick={() => setShowLandlordSetup(true)}
          >
            <Building2 className="w-4 h-4 mr-2" />
            Become Landlord
          </Button>
        )}
      </div>

      {!landlord ? (
        <Card className="bg-white shadow-sm">
          <CardContent className="py-12 text-center">
            <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Landlord Portal</h3>
            <p className="text-slate-500 mb-4">List your properties, manage tenants, and track rental income</p>
            <Button 
              className="bg-gradient-to-r from-indigo-600 to-purple-600"
              onClick={() => setShowLandlordSetup(true)}
            >
              Get Started
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Landlord Stats */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <Home className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Properties</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{landlordStats?.totalProperties || 0}</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <Users className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Tenants</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{landlordStats?.totalTenants || 0}</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <Banknote className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Monthly Revenue</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(landlordStats?.monthlyRevenue || 0)}</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-slate-500 mb-1">
                  <PieChart className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wide">Occupancy</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{Math.round(landlordStats?.occupancyRate || 0)}%</p>
              </CardContent>
            </Card>
          </div>

          {/* Verification Status */}
          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {landlord.isVerified ? (
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  ) : (
                    <AlertCircle className="w-8 h-8 text-amber-500" />
                  )}
                  <div>
                    <p className="font-semibold text-slate-900">
                      {landlord.isVerified ? 'Verified Landlord' : 'Verification Pending'}
                    </p>
                    <p className="text-sm text-slate-500">
                      {landlord.isVerified 
                        ? 'Your profile is verified' 
                        : 'Complete verification to unlock all features'}
                    </p>
                  </div>
                </div>
                <Badge variant={landlord.isVerified ? 'default' : 'secondary'}>
                  {landlord.subscriptionPlan}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Properties List */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Your Properties</h3>
            <Button variant="outline" onClick={() => setShowAddProperty(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Property
            </Button>
          </div>

          {properties.length === 0 ? (
            <Card className="bg-white shadow-sm">
              <CardContent className="py-8 text-center text-slate-500">
                No properties added yet
              </CardContent>
            </Card>
          ) : (
            properties.map((property) => (
              <Card key={property.id} className="bg-white shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-indigo-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{property.name}</h3>
                        <p className="text-sm text-slate-500">{property.address}, {property.city}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">{property.type}</Badge>
                          <Badge variant={property.status === 'AVAILABLE' ? 'default' : 'secondary'}>
                            {property.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-slate-900">{formatCurrency(property.monthlyRent)}</p>
                      <p className="text-xs text-slate-500">per month</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {property.availableUnits}/{property.totalUnits} available
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </>
      )}
    </div>
  )
}
