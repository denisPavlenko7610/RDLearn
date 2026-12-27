import {initializeApp} from 'firebase/app';
import {
    GoogleAuthProvider,
    browserLocalPersistence,
    browserPopupRedirectResolver,
    deleteUser,
    indexedDBLocalPersistence,
    initializeAuth,
    reauthenticateWithPopup,
    signInWithPopup,
    signOut,
    type User,
} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore/lite';
import type {CloudClient, CloudUser} from './cloud-account.ts';
import {createFirestoreCloud} from './firestore-cloud.ts';

/**
 * This configuration is public by design: every browser that opens the site receives it.
 * Access is limited by firebase/firestore.rules and by the authorized domains of the project.
 */
const firebaseConfig = {
    apiKey: 'AIzaSyBcbYB5h1MM2NvYAIRW9_Ho9GxbUzGHF2c',
    authDomain: 'rdlearn-f57a1.firebaseapp.com',
    projectId: 'rdlearn-f57a1',
    appId: '1:650968509612:web:1bb73f8ac9bb65a5414309',
};

/** Firebase lets an account be deleted only within five minutes of signing in. */
const recentSignInMs = 4 * 60 * 1000;

const toCloudUser = (user: User): CloudUser => ({
    uid: user.uid,
    name: user.displayName || user.email || user.uid,
    googleId: user.providerData.find(({providerId}) => providerId === GoogleAuthProvider.PROVIDER_ID)?.uid,
});

export function createFirebaseClient(): CloudClient {
    const app = initializeApp(firebaseConfig);
    const auth = initializeAuth(app, {
        persistence: [indexedDBLocalPersistence, browserLocalPersistence],
        popupRedirectResolver: browserPopupRedirectResolver,
    });
    auth.languageCode = 'ru';
    const firestore = getFirestore(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: 'select_account'});

    return {
        async currentUser() {
            await auth.authStateReady();
            return auth.currentUser && toCloudUser(auth.currentUser);
        },
        signIn: async () => toCloudUser((await signInWithPopup(auth, provider)).user),
        signOut: () => signOut(auth),
        progress: uid => createFirestoreCloud(firestore, uid),
        async confirmRecentSignIn() {
            const user = auth.currentUser;
            if (!user) return;
            const signedInAt = Date.parse(user.metadata.lastSignInTime ?? '');
            if (!(Date.now() - signedInAt < recentSignInMs)) await reauthenticateWithPopup(user, provider);
        },
        async deleteUser() {
            if (auth.currentUser) await deleteUser(auth.currentUser);
        },
    };
}
