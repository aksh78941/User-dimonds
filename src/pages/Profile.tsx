import { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { auth, signOut, db, doc, updateDoc, handleFirestoreError, OperationType } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, LogOut, Save, Mail, Hash } from 'lucide-react';
import { toast } from 'sonner';

export function Profile() {
  const { user } = useAuthStore();
  const [ffUid, setFfUid] = useState(user?.ffUid || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { ffUid });
      toast.success('Profile updated successfully!');
    } catch (error: any) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
    } catch (error: any) {
      toast.error('Failed to logout: ' + error.message);
    }
  };

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold tracking-tight">Profile</h2>
        <p className="text-muted-foreground">Manage your account settings</p>
      </div>

      <Card className="border-2 border-primary/20 bg-gradient-to-b from-card to-primary/5">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mb-4">
            <User className="w-10 h-10 text-primary" />
          </div>
          <CardTitle className="text-xl">{user?.name}</CardTitle>
          <CardDescription className="flex items-center justify-center gap-1">
            <Mail className="w-3 h-3" />
            {user?.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="ffuid" className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-muted-foreground" />
              Free Fire UID
            </Label>
            <div className="flex gap-2">
              <Input
                id="ffuid"
                placeholder="Enter your Free Fire UID"
                value={ffUid}
                onChange={(e) => setFfUid(e.target.value)}
                className="bg-secondary/50"
              />
              <Button onClick={handleSave} disabled={loading || ffUid === user?.ffUid}>
                {loading ? 'Saving...' : <Save className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t">
            <div className="flex justify-between items-center text-sm font-medium bg-secondary/50 p-3 rounded-lg">
              <span className="text-muted-foreground">Account Status</span>
              <span className={user?.isBanned ? 'text-red-500' : 'text-green-500'}>
                {user?.isBanned ? 'Banned' : 'Active'}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm font-medium bg-secondary/50 p-3 rounded-lg">
              <span className="text-muted-foreground">Joined</span>
              <span>{user?.createdAt?.toDate().toLocaleDateString()}</span>
            </div>
          </div>

          <Button variant="destructive" className="w-full h-12 text-lg font-semibold shadow-lg shadow-destructive/20" onClick={handleLogout}>
            <LogOut className="w-5 h-5 mr-2" />
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
