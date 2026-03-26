import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import { useAuthStore } from '@/store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Medal, Award, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface Leader {
  id: string;
  name: string;
  diamonds: number;
}

export function Leaderboard() {
  const { user } = useAuthStore();
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const q = query(
          collection(db, 'users'),
          orderBy('diamonds', 'desc'),
          limit(50)
        );
        const snapshot = await getDocs(q);
        const fetchedLeaders: Leader[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          fetchedLeaders.push({
            id: doc.id,
            name: data.name || 'Anonymous User',
            diamonds: data.diamonds || 0,
          });
        });
        setLeaders(fetchedLeaders);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-md mx-auto pb-20">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-2">
          <Trophy className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Leaderboard</h1>
        <p className="text-muted-foreground text-sm">Top 50 diamond earners</p>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card/50 backdrop-blur">
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {leaders.map((leader, index) => {
              const isCurrentUser = leader.id === user?.uid;
              
              let RankIcon = null;
              let rankColor = "text-muted-foreground";
              let bgColor = "bg-transparent";

              if (index === 0) {
                RankIcon = Trophy;
                rankColor = "text-yellow-500";
                bgColor = "bg-yellow-500/10";
              } else if (index === 1) {
                RankIcon = Medal;
                rankColor = "text-gray-400";
                bgColor = "bg-gray-400/10";
              } else if (index === 2) {
                RankIcon = Award;
                rankColor = "text-amber-600";
                bgColor = "bg-amber-600/10";
              }

              return (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  key={leader.id}
                  className={cn(
                    "flex items-center justify-between p-4 transition-colors",
                    isCurrentUser ? "bg-primary/5 border-l-4 border-primary" : bgColor,
                    "hover:bg-secondary/50"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn("w-8 text-center font-bold text-lg", rankColor)}>
                      {RankIcon ? <RankIcon className="w-6 h-6 mx-auto" /> : `#${index + 1}`}
                    </div>
                    <div>
                      <p className={cn(
                        "font-medium",
                        isCurrentUser && "text-primary font-bold"
                      )}>
                        {leader.name}
                        {isCurrentUser && <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">You</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-secondary/50 px-3 py-1 rounded-full">
                    <span className="text-sm font-bold">{leader.diamonds}</span>
                    <span className="text-xs">💎</span>
                  </div>
                </motion.div>
              );
            })}

            {leaders.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">
                No users found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
