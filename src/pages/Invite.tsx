import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { db, doc, updateDoc, increment, collection, query, where, getDocs, handleFirestoreError, OperationType, orderBy } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Copy, Share2, Users, Gift, Clock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ReferredUser {
  id: string;
  name: string;
  createdAt: any;
}

export function Invite() {
  const { user } = useAuthStore();
  const [redeemCode, setRedeemCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    const fetchReferralHistory = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'users'),
          where('referredBy', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        const users: ReferredUser[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          users.push({
            id: doc.id,
            name: data.name || 'Anonymous User',
            createdAt: data.createdAt,
          });
        });
        
        // Sort client-side to avoid needing a composite index immediately
        users.sort((a, b) => {
          const timeA = a.createdAt?.toMillis?.() || 0;
          const timeB = b.createdAt?.toMillis?.() || 0;
          return timeB - timeA;
        });
        
        setReferredUsers(users);
      } catch (error) {
        console.error('Error fetching referral history:', error);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchReferralHistory();
  }, [user]);

  const handleCopy = () => {
    if (user?.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      toast.success('Referral code copied!');
    }
  };

  const handleShare = async () => {
    if (navigator.share && user?.referralCode) {
      try {
        await navigator.share({
          title: 'Join Rewards FF',
          text: `Use my referral code ${user.referralCode} to get free diamonds!`,
          url: window.location.origin,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      handleCopy();
    }
  };

  const handleRedeem = async () => {
    if (!user) return;
    if (!redeemCode) {
      toast.error('Please enter a referral code');
      return;
    }
    if (user.referredBy) {
      toast.error('You have already redeemed a referral code');
      return;
    }
    if (redeemCode === user.referralCode) {
      toast.error('You cannot use your own referral code');
      return;
    }

    setRedeeming(true);
    try {
      // Find the user with this referral code
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('referralCode', '==', redeemCode));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        toast.error('Invalid referral code');
        setRedeeming(false);
        return;
      }

      const referrerDoc = querySnapshot.docs[0];
      const referrerId = referrerDoc.id;

      // Update current user
      const currentUserRef = doc(db, 'users', user.uid);
      await updateDoc(currentUserRef, {
        referredBy: referrerId,
      });

      // Reward the referrer
      const referrerRef = doc(db, 'users', referrerId);
      await updateDoc(referrerRef, {
        diamonds: increment(10),
      });

      toast.success('Referral code redeemed successfully!');
      setRedeemCode('');
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `users`);
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Invite Friends</h2>
        <p className="text-muted-foreground">Earn 10 diamonds for every friend who joins</p>
      </div>

      <Card className="border-2 border-green-500/20 bg-gradient-to-b from-card to-green-500/5">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto bg-green-500/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <Users className="w-8 h-8 text-green-500" />
          </div>
          <CardTitle className="text-xl">Your Referral Code</CardTitle>
          <CardDescription>Share this code with your friends</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-2">
            <Input 
              readOnly 
              value={user?.referralCode || ''} 
              className="font-mono text-center text-lg font-bold tracking-widest bg-secondary/50" 
            />
            <Button variant="secondary" size="icon" onClick={handleCopy}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>

          <Button className="w-full h-12 text-lg font-semibold shadow-lg shadow-green-500/20 bg-green-600 hover:bg-green-700 text-white" onClick={handleShare}>
            <Share2 className="w-5 h-5 mr-2" />
            Share Now
          </Button>

          <div className="pt-6 border-t">
            <h3 className="font-semibold mb-4">How it works</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-xs shrink-0">1</div>
                <p>Share your code with friends</p>
              </li>
              <li className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-xs shrink-0">2</div>
                <p>Friend signs up using your code</p>
              </li>
              <li className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-xs shrink-0">3</div>
                <p>You get 10 diamonds instantly!</p>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {!user?.referredBy && (
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              Redeem Code
            </CardTitle>
            <CardDescription>Enter a friend's referral code</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="Enter referral code"
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                className="uppercase"
              />
              <Button onClick={handleRedeem} disabled={redeeming || !redeemCode}>
                {redeeming ? 'Redeeming...' : 'Redeem'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Referral History
          </CardTitle>
          <CardDescription>Users who joined using your code</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : referredUsers.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2 px-2">
                <span>Total Invited: <strong className="text-foreground">{referredUsers.length}</strong></span>
                <span>Earned: <strong className="text-primary">{referredUsers.length * 10} 💎</strong></span>
              </div>
              <div className="divide-y divide-border/50 border rounded-lg overflow-hidden">
                {referredUsers.map((referredUser) => (
                  <div key={referredUser.id} className="flex items-center justify-between p-3 bg-card hover:bg-secondary/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {referredUser.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{referredUser.name}</p>
                        <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3 mr-1" />
                          {referredUser.createdAt ? format(referredUser.createdAt.toDate(), 'MMM d, yyyy') : 'Unknown date'}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-primary bg-primary/10 px-2 py-1 rounded">
                      +10 💎
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>You haven't invited anyone yet.</p>
              <p className="text-sm mt-1">Share your code to start earning!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
