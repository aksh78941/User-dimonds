import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { db, doc, updateDoc, increment, serverTimestamp, collection, addDoc, handleFirestoreError, OperationType } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PlaySquare, CheckCircle2, Timer, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';

const AD_DURATION = 40; // seconds
const REWARD_AMOUNT = 2;
const DAILY_LIMIT = 100;
const COOLDOWN_DURATION = 10; // seconds

const AD_LINKS = [
  'https://omg10.com/4/10737196',
  'https://omg10.com/4/10601728',
  'https://omg10.com/4/10601726',
  'https://omg10.com/4/10601727'
];

type EarnStatus = 'idle' | 'loading' | 'watching' | 'completed' | 'cooldown';

export function Earn() {
  const { user } = useAuthStore();
  const [status, setStatus] = useState<EarnStatus>('idle');
  const [timeLeft, setTimeLeft] = useState(AD_DURATION);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [adsWatchedToday, setAdsWatchedToday] = useState(user?.dailyAdsWatched || 0);
  const [lastAdIndex, setLastAdIndex] = useState(-1);
  const [currentAdLink, setCurrentAdLink] = useState('');

  useEffect(() => {
    if (user) {
      // Basic check for daily reset (client-side for prototype)
      const lastWatched = user.lastAdWatchedAt?.toDate?.();
      if (lastWatched) {
        const today = new Date();
        if (
          lastWatched.getDate() !== today.getDate() ||
          lastWatched.getMonth() !== today.getMonth() ||
          lastWatched.getFullYear() !== today.getFullYear()
        ) {
          setAdsWatchedToday(0);
        } else {
          setAdsWatchedToday(user.dailyAdsWatched || 0);
        }
      } else {
        setAdsWatchedToday(0);
      }
    }
  }, [user]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (status === 'watching') {
          if (timeLeft > 0) {
            // Returned too early
            setStatus('idle');
            toast.error('You returned too early! You must watch the ad for 40 seconds.');
          } else {
            // Finished watching and returned
            setStatus('completed');
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [status, timeLeft]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (status === 'watching' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            if (document.visibilityState === 'visible') {
              setStatus('completed');
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (status === 'cooldown' && cooldownLeft > 0) {
      timer = setInterval(() => {
        setCooldownLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setStatus('idle');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [status, cooldownLeft]);

  const getRandomAd = () => {
    let nextIndex;
    if (AD_LINKS.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * AD_LINKS.length);
      } while (nextIndex === lastAdIndex);
    } else {
      nextIndex = 0;
    }
    setLastAdIndex(nextIndex);
    return AD_LINKS[nextIndex];
  };

  const startAd = () => {
    if (adsWatchedToday >= DAILY_LIMIT) {
      toast.error('Daily limit reached. Come back tomorrow!');
      return;
    }
    
    const link = getRandomAd();
    setCurrentAdLink(link);
    setStatus('loading');
    
    // Small delay to show loading state before opening tab
    setTimeout(() => {
      const newWindow = window.open(link, '_blank');
      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        toast.error('Popup blocked! Please allow popups to watch ads.');
        setStatus('idle');
        return;
      }
      setStatus('watching');
      setTimeLeft(AD_DURATION);
    }, 800);
  };

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  const claimReward = async () => {
    if (!user || status !== 'completed') return;

    try {
      // Log ad view
      await addDoc(collection(db, 'ad_views'), {
        userId: user.uid,
        adLink: currentAdLink,
        reward: REWARD_AMOUNT,
        timestamp: serverTimestamp(),
      });

      // Update user
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        diamonds: increment(REWARD_AMOUNT),
        dailyAdsWatched: increment(1),
        lastAdWatchedAt: serverTimestamp(),
      });
      
      toast.success(`You earned ${REWARD_AMOUNT} diamonds!`);
      setAdsWatchedToday((prev) => prev + 1);
      
      // Trigger celebration animation
      triggerConfetti();
      
      setStatus('cooldown');
      setCooldownLeft(COOLDOWN_DURATION);
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Watch & Earn</h2>
        <p className="text-muted-foreground">Watch sponsored content to earn diamonds</p>
      </div>

      <Card className="border-2 border-blue-500/20 bg-gradient-to-b from-card to-blue-500/5">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto bg-blue-500/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <PlaySquare className="w-8 h-8 text-blue-500" />
          </div>
          <CardTitle className="text-xl">Monetag Ads</CardTitle>
          <CardDescription>
            {adsWatchedToday} / {DAILY_LIMIT} ads watched today
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-center">
          
          {status === 'idle' && (
            <Button 
              className="w-full h-14 text-lg font-semibold shadow-lg shadow-blue-500/20" 
              onClick={startAd}
              disabled={adsWatchedToday >= DAILY_LIMIT}
            >
              <PlaySquare className="w-5 h-5 mr-2" />
              Watch Ad & Earn {REWARD_AMOUNT} 💎
            </Button>
          )}

          {status === 'loading' && (
            <div className="space-y-4 py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-sm font-medium animate-pulse">Loading Ad...</p>
            </div>
          )}

          {status === 'watching' && (
            <div className="space-y-4 py-2">
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center w-24 h-24 rounded-full border-4 border-primary/20">
                  <span className="text-3xl font-bold text-primary">{timeLeft}s</span>
                  <svg className="absolute top-0 left-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-primary transition-all duration-1000 ease-linear"
                      strokeDasharray={`${(timeLeft / AD_DURATION) * 301} 301`}
                    />
                  </svg>
                </div>
              </div>
              <div className="bg-amber-500/10 text-amber-600 dark:text-amber-400 p-3 rounded-lg flex items-start gap-2 text-sm text-left">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>Do not close the ad or return to this tab until the timer finishes, or you will lose your reward!</p>
              </div>
            </div>
          )}

          {status === 'completed' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="space-y-4 py-2"
            >
              <motion.div 
                initial={{ rotate: -180, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
                className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto text-green-500"
              >
                <CheckCircle2 className="w-8 h-8" />
              </motion.div>
              <h3 className="text-lg font-bold text-green-500">Ad Completed!</h3>
              <Button 
                className="w-full h-14 text-lg font-semibold bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/20" 
                onClick={claimReward}
              >
                Claim {REWARD_AMOUNT} Diamonds
              </Button>
            </motion.div>
          )}

          {status === 'cooldown' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6 py-4"
            >
              <div className="bg-primary/10 p-4 rounded-xl border border-primary/20">
                <Timer className="w-10 h-10 text-primary mx-auto mb-3 animate-pulse" />
                <h3 className="text-lg font-bold text-primary mb-1">Cooldown Active</h3>
                <p className="text-sm text-muted-foreground">
                  To ensure the best rewards and prevent spam, please wait a moment before watching your next ad.
                </p>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-end px-2">
                  <span className="font-medium text-muted-foreground">Ready in</span>
                  <span className="text-5xl font-black text-primary tabular-nums tracking-tighter">{cooldownLeft}s</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-3 overflow-hidden shadow-inner">
                  <div 
                    className="bg-gradient-to-r from-primary/60 to-primary h-full transition-all duration-1000 ease-linear rounded-full" 
                    style={{ width: `${(1 - cooldownLeft / COOLDOWN_DURATION) * 100}%` }}
                  />
                </div>
              </div>
            </motion.div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
