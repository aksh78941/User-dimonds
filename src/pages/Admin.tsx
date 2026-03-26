import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { db, collection, getDocs, doc, updateDoc, query, orderBy, where, handleFirestoreError, OperationType } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Users, Wallet, ShieldAlert, Search, Edit2, Ban, CheckCircle2, XCircle, Save, X } from 'lucide-react';
import { toast } from 'sonner';

export function Admin() {
  const { user } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'withdrawals'>('dashboard');
  
  // State for inline diamond editing
  const [editingDiamondsUserId, setEditingDiamondsUserId] = useState<string | null>(null);
  const [editingDiamondsValue, setEditingDiamondsValue] = useState<string>('');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      setUsers(usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const withdrawalsSnap = await getDocs(query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc')));
      setWithdrawals(withdrawalsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error: any) {
      handleFirestoreError(error, OperationType.LIST, 'users/withdrawals');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUserStatus = async (userId: string, isBanned: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isBanned });
      setUsers(users.map(u => u.id === userId ? { ...u, isBanned } : u));
      toast.success(`User ${isBanned ? 'banned' : 'unbanned'} successfully`);
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleSaveDiamonds = async (userId: string) => {
    const newDiamonds = parseInt(editingDiamondsValue, 10);
    if (isNaN(newDiamonds) || newDiamonds < 0) {
      toast.error('Please enter a valid positive number');
      return;
    }

    try {
      await updateDoc(doc(db, 'users', userId), { diamonds: newDiamonds });
      setUsers(users.map(u => u.id === userId ? { ...u, diamonds: newDiamonds } : u));
      toast.success('Diamond balance updated successfully');
      setEditingDiamondsUserId(null);
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleUpdateWithdrawalStatus = async (withdrawalId: string, status: 'approved' | 'rejected', userId: string, amount: number) => {
    try {
      await updateDoc(doc(db, 'withdrawals', withdrawalId), { status });
      
      // If rejected, refund diamonds
      if (status === 'rejected') {
        const userRef = doc(db, 'users', userId);
        const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', userId)));
        if (!userDoc.empty) {
          const currentDiamonds = userDoc.docs[0].data().diamonds;
          await updateDoc(userRef, { diamonds: currentDiamonds + amount });
        }
      }

      setWithdrawals(withdrawals.map(w => w.id === withdrawalId ? { ...w, status } : w));
      toast.success(`Withdrawal ${status}`);
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawalId}`);
    }
  };

  if (user?.role !== 'admin') {
    return <div className="text-center p-8">Access Denied</div>;
  }

  const totalDiamonds = users.reduce((acc, curr) => acc + (curr.diamonds || 0), 0);
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending').length;

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.ffUid?.includes(searchQuery)
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Admin Panel</h2>
        <div className="flex gap-2">
          <Button variant={activeTab === 'dashboard' ? 'default' : 'outline'} onClick={() => setActiveTab('dashboard')}>Dashboard</Button>
          <Button variant={activeTab === 'users' ? 'default' : 'outline'} onClick={() => setActiveTab('users')}>Users</Button>
          <Button variant={activeTab === 'withdrawals' ? 'default' : 'outline'} onClick={() => setActiveTab('withdrawals')}>Withdrawals</Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="w-4 h-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total Diamonds</CardTitle>
                  <Wallet className="w-4 h-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalDiamonds}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Pending Withdrawals</CardTitle>
                  <ShieldAlert className="w-4 h-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{pendingWithdrawals}</div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'users' && (
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <div className="relative mt-2">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredUsers.map(u => (
                    <div key={u.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg bg-card gap-4">
                      <div className="flex-1">
                        <p className="font-medium">{u.name} <span className="text-xs text-muted-foreground">({u.email})</span></p>
                        <p className="text-sm text-muted-foreground">UID: {u.ffUid || 'N/A'}</p>
                        
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-muted-foreground">Diamonds:</span>
                          {editingDiamondsUserId === u.id ? (
                            <div className="flex items-center gap-1">
                              <Input 
                                type="number" 
                                value={editingDiamondsValue}
                                onChange={(e) => setEditingDiamondsValue(e.target.value)}
                                className="w-24 h-7 text-sm"
                                min="0"
                              />
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600" onClick={() => handleSaveDiamonds(u.id)}>
                                <Save className="w-4 h-4" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600" onClick={() => setEditingDiamondsUserId(null)}>
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-bold">{u.diamonds}</span>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                className="h-6 w-6 text-muted-foreground hover:text-primary" 
                                onClick={() => {
                                  setEditingDiamondsUserId(u.id);
                                  setEditingDiamondsValue(u.diamonds?.toString() || '0');
                                }}
                              >
                                <Edit2 className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                        
                        <p className="text-xs text-muted-foreground mt-1">Role: {u.role} | Status: {u.isBanned ? 'Banned' : 'Active'}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant={u.isBanned ? 'default' : 'destructive'} 
                          size="sm"
                          onClick={() => handleUpdateUserStatus(u.id, !u.isBanned)}
                        >
                          <Ban className="w-4 h-4 mr-1" />
                          {u.isBanned ? 'Unban' : 'Ban'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'withdrawals' && (
            <Card>
              <CardHeader>
                <CardTitle>Withdrawal Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {withdrawals.map(w => {
                    const user = users.find(u => u.uid === w.userId);
                    return (
                      <div key={w.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg bg-card gap-4">
                        <div>
                          <p className="font-medium">{w.amount} Diamonds via {w.method}</p>
                          <p className="text-sm text-muted-foreground">Account: {w.account}</p>
                          <p className="text-xs text-muted-foreground">
                            User: {user?.name || 'Unknown'} ({user?.email || 'Unknown'})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Date: {w.createdAt?.toDate().toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {w.status === 'pending' ? (
                            <>
                              <Button 
                                variant="outline" 
                                className="text-green-600 border-green-600 hover:bg-green-50"
                                onClick={() => handleUpdateWithdrawalStatus(w.id, 'approved', w.userId, w.amount)}
                              >
                                <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
                              </Button>
                              <Button 
                                variant="outline" 
                                className="text-red-600 border-red-600 hover:bg-red-50"
                                onClick={() => handleUpdateWithdrawalStatus(w.id, 'rejected', w.userId, w.amount)}
                              >
                                <XCircle className="w-4 h-4 mr-1" /> Reject
                              </Button>
                            </>
                          ) : (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              w.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {w.status.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
