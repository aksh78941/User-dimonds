import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { db, collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, increment, orderBy, handleFirestoreError, OperationType } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';

const WITHDRAW_METHODS = [
  { id: 'freefire', name: 'Free Fire Top-up', icon: '🎮', placeholder: 'Enter Player UID' },
  { id: 'bkash', name: 'bKash', icon: '📱', placeholder: 'Enter bKash Number' },
  { id: 'nagad', name: 'Nagad', icon: '💸', placeholder: 'Enter Nagad Number' },
];

export function Withdraw() {
  const { user } = useAuthStore();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('freefire');
  const [account, setAccount] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (user?.uid) {
      fetchHistory();
    }
  }, [user?.uid]);

  const fetchHistory = async () => {
    try {
      const q = query(
        collection(db, 'withdrawals'),
        where('userId', '==', user?.uid),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'withdrawals');
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const withdrawAmount = parseInt(amount);
    if (isNaN(withdrawAmount) || withdrawAmount < 200) {
      toast.error('Minimum withdrawal is 200 diamonds');
      return;
    }
    if (withdrawAmount > 5000) {
      toast.error('Maximum withdrawal is 5000 diamonds per day');
      return;
    }
    if (withdrawAmount > user.diamonds) {
      toast.error('Insufficient diamonds');
      return;
    }
    if (!account) {
      toast.error('Please enter account details');
      return;
    }

    setLoading(true);
    try {
      // Create withdrawal request
      await addDoc(collection(db, 'withdrawals'), {
        userId: user.uid,
        amount: withdrawAmount,
        method,
        account,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // Deduct diamonds
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        diamonds: increment(-withdrawAmount),
      });

      toast.success('Withdrawal request submitted successfully!');
      setAmount('');
      setAccount('');
      fetchHistory();
    } catch (error: any) {
      handleFirestoreError(error, OperationType.CREATE, 'withdrawals');
    } finally {
      setLoading(false);
    }
  };

  const selectedMethod = WITHDRAW_METHODS.find(m => m.id === method);

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Withdraw</h2>
        <p className="text-muted-foreground">Convert your diamonds to real rewards</p>
      </div>

      <Card className="border-2 border-blue-500/20 bg-gradient-to-b from-card to-blue-500/5">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto bg-blue-500/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <Wallet className="w-8 h-8 text-blue-500" />
          </div>
          <CardTitle className="text-xl">Available Balance</CardTitle>
          <CardDescription className="text-2xl font-bold text-foreground mt-2">
            💎 {user?.diamonds || 0}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleWithdraw} className="space-y-4">
            <div className="space-y-2">
              <Label>Select Method</Label>
              <div className="grid grid-cols-3 gap-2">
                {WITHDRAW_METHODS.map((m) => (
                  <Button
                    key={m.id}
                    type="button"
                    variant={method === m.id ? 'default' : 'outline'}
                    className="flex flex-col h-auto py-3 gap-1"
                    onClick={() => setMethod(m.id)}
                  >
                    <span className="text-xl">{m.icon}</span>
                    <span className="text-xs">{m.name}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="account">Account Details</Label>
              <Input
                id="account"
                placeholder={selectedMethod?.placeholder}
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (Min: 200)</Label>
              <Input
                id="amount"
                type="number"
                min="200"
                max="5000"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full h-12 text-lg font-semibold shadow-lg shadow-blue-500/20" disabled={loading}>
              {loading ? 'Processing...' : 'Withdraw Now'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h3 className="font-semibold text-lg">History</h3>
        {history.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm bg-secondary/30 rounded-lg">
            No withdrawal history
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <Card key={item.id} className="bg-secondary/30 border-none shadow-none">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-lg">
                      {WITHDRAW_METHODS.find(m => m.id === item.method)?.icon}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{item.amount} Diamonds</p>
                      <p className="text-xs text-muted-foreground">{item.account}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {item.status === 'pending' && <span className="flex items-center gap-1 text-xs text-orange-500 font-medium"><Clock className="w-3 h-3" /> Pending</span>}
                    {item.status === 'approved' && <span className="flex items-center gap-1 text-xs text-green-500 font-medium"><CheckCircle2 className="w-3 h-3" /> Approved</span>}
                    {item.status === 'rejected' && <span className="flex items-center gap-1 text-xs text-red-500 font-medium"><XCircle className="w-3 h-3" /> Rejected</span>}
                    <span className="text-[10px] text-muted-foreground">
                      {item.createdAt?.toDate().toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
