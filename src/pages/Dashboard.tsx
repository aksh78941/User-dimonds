import { useAuthStore } from '@/store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { PlaySquare, Users, Wallet } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuthStore();

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl p-6 text-white shadow-lg">
        <h2 className="text-lg font-medium opacity-90">Total Balance</h2>
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-4xl font-bold">{user?.diamonds || 0}</span>
          <span className="text-sm font-medium opacity-80">Diamonds</span>
        </div>
        <div className="mt-6 flex gap-3">
          <Button asChild variant="secondary" className="flex-1 bg-white/20 hover:bg-white/30 text-white border-0">
            <Link to="/withdraw">Withdraw</Link>
          </Button>
          <Button asChild variant="secondary" className="flex-1 bg-white text-blue-600 hover:bg-gray-100 border-0">
            <Link to="/earn">Earn More</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Link to="/earn">
          <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
            <CardHeader className="p-4 pb-2">
              <PlaySquare className="w-8 h-8 text-blue-500 mb-2" />
              <CardTitle className="text-base">Watch Ads</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <p className="text-xs text-muted-foreground">+2 Diamonds per ad</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/invite">
          <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
            <CardHeader className="p-4 pb-2">
              <Users className="w-8 h-8 text-green-500 mb-2" />
              <CardTitle className="text-base">Invite Friends</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <p className="text-xs text-muted-foreground">+10 Diamonds per friend</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Wallet className="w-5 h-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground text-sm">
            No recent activity
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
