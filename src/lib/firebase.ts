// Firebase Integration - Mock & Ready for Firebase SDK
// Provides mock functions for testing and placeholders for real Firebase integration

export interface FirebaseUser {
  uid: string;
  email: string;
  displayName: string;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  score: number;
  captures: number;
  accuracy: number;
  avgTime: string;
  timestamp: number;
}

// Mock Firebase functions (for offline testing or development)
export const mockFirebase = {
  // Authentication
  signIn: async (email: string, password: string): Promise<FirebaseUser> => {
    return {
      uid: 'mock-uid',
      email,
      displayName: 'Mock User',
    };
  },

  signOut: async (): Promise<void> => {
    console.log('User signed out (mock)');
  },

  // Leaderboard
  submitScore: async (score: number, captures: number, accuracy: number, avgTime: string): Promise<void> => {
    console.log('Score submitted (mock):', { score, captures, accuracy, avgTime });
  },

  getLeaderboard: async (): Promise<LeaderboardEntry[]> => {
    return [
      {
        uid: '1',
        displayName: 'Commander Steel',
        score: 15750,
        captures: 42,
        accuracy: 94,
        avgTime: '02:15',
        timestamp: Date.now(),
      },
      {
        uid: '2',
        displayName: 'Pilot Nova',
        score: 14230,
        captures: 38,
        accuracy: 89,
        avgTime: '02:45',
        timestamp: Date.now(),
      },
      // ...additional mock entries
    ];
  },
};

// Firebase configuration placeholder
export const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id",
};

// ------------------- Uncomment & Configure for Real Firebase -------------------
// import { initializeApp } from 'firebase/app';
// import { getAuth } from 'firebase/auth';
// import { getFirestore } from 'firebase/firestore';

// const app = initializeApp(firebaseConfig);
// export const auth = getAuth(app);
// export const db = getFirestore(app);
