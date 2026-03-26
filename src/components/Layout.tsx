import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, PlaySquare, Users, Wallet, User, ShieldAlert, Moon, Sun, Trophy, BellRing } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';
import { toast } from 'sonner';

export function Layout() {
  const location = useLocation();
  const { user } = useAuthStore();
  const [isDark, setIsDark] = useState(false);
  const prevDiamondsRef = useRef(user?.diamonds);

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);
  }, []);

  // Listen for referral bonus updates
  useEffect(() => {
    if (user && prevDiamondsRef.current !== undefined) {
      const diff = user.diamonds - prevDiamondsRef.current;
      // 10 diamonds is the exact amount for a referral bonus
      if (diff === 10) {
        toast.success('Referral Bonus!', {
          description: 'Someone used your referral code. You earned 10 diamonds.',
          duration: 6000,
          icon: <Users className="w-5 h-5 text-blue-500" />
        });
      }
    }
    prevDiamondsRef.current = user?.diamonds;
  }, [user?.diamonds]);

  // Listen for withdrawal status updates
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'withdrawals'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'modified') {
          const data = change.doc.data();
          if (data.status === 'approved') {
            toast.success(`Withdrawal Approved!`, { 
              description: `Your request for ${data.amount} diamonds has been processed.`,
              duration: 8000,
              icon: <BellRing className="w-5 h-5 text-green-500" />
            });
          } else if (data.status === 'rejected') {
            toast.error(`Withdrawal Rejected`, { 
              description: `Your request for ${data.amount} diamonds was rejected. Diamonds have been refunded.`,
              duration: 8000,
              icon: <BellRing className="w-5 h-5 text-red-500" />
            });
          }
        }
      });
    }, (error) => {
      console.error("Error listening to withdrawals:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const toggleTheme = () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    if (newTheme) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Earn', path: '/earn', icon: PlaySquare },
    { name: 'Top', path: '/leaderboard', icon: Trophy },
    { name: 'Invite', path: '/invite', icon: Users },
    { name: 'Withdraw', path: '/withdraw', icon: Wallet },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  if (user?.role === 'admin') {
    navItems.push({ name: 'Admin', path: '/admin', icon: ShieldAlert });
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground transition-colors duration-300">
      <header className="flex items-center justify-between p-4 border-b bg-card">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold">
            R
          </div>
          <h1 className="font-bold text-lg">Rewards FF</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-secondary transition-colors">
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2 bg-secondary px-3 py-1.5 rounded-full">
            <span className="text-sm font-medium">💎 {user?.diamonds || 0}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t bg-card pb-safe">
        <div className="flex justify-around items-center h-16 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full space-y-1 text-muted-foreground transition-colors",
                  isActive && "text-primary"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
