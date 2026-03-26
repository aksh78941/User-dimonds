import React, { useEffect } from 'react';
import { auth, db, onAuthStateChanged, doc, getDoc, setDoc, serverTimestamp, onSnapshot, handleFirestoreError, OperationType } from '@/firebase';
import { useAuthStore } from '@/store/useAuthStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    let unsubscribeUser: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userSnap = await getDoc(userRef);

          if (!userSnap.exists()) {
            // Create new user
            const newUser = {
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || 'User',
              email: firebaseUser.email || '',
              diamonds: 0,
              referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
              role: firebaseUser.email === 'animebyakash@gmail.com' ? 'admin' : 'user',
              isBanned: false,
              createdAt: serverTimestamp(),
              dailyAdsWatched: 0,
            };
            await setDoc(userRef, newUser);
          } else {
            // Ensure the default admin has the admin role if they were created before
            if (firebaseUser.email === 'animebyakash@gmail.com' && userSnap.data().role !== 'admin') {
              await setDoc(userRef, { role: 'admin' }, { merge: true });
            }
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }

        // Listen for real-time updates
        unsubscribeUser = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            setUser(doc.data() as any);
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        });
      } else {
        setUser(null);
        if (unsubscribeUser) unsubscribeUser();
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUser) unsubscribeUser();
    };
  }, [setUser, setLoading]);

  return <>{children}</>;
}
