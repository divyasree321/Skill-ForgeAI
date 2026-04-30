import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';

export const dbService = {
  async saveUserProfile(userId: string, data: any) {
    const path = `users/${userId}`;
    try {
      await setDoc(doc(db, path), {
        ...data,
        lastUpdated: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getUserProfile(userId: string) {
    const path = `users/${userId}`;
    try {
      const snap = await getDoc(doc(db, path));
      if (snap.exists()) {
        const data = snap.data();
        // Convert Firestore Timestamp to ISO string if needed
        return {
          ...data,
          lastUpdated: data.lastUpdated?.toDate?.()?.toISOString() || data.lastUpdated
        };
      }
      return { xp: 0, level: 1, name: "Learner", uid: userId };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async addXP(userId: string, amount: number) {
    const profile = await this.getUserProfile(userId) || { xp: 0, level: 1 };
    const newXp = (profile.xp || 0) + amount;
    const newLevel = Math.floor(newXp / 1000) + 1;
    
    await this.saveUserProfile(userId, { 
      ...profile,
      xp: newXp,
      level: newLevel
    });
    return { newXp, newLevel };
  },

  async addChatMessage(userId: string, chatId: string, message: any) {
    const path = `users/${userId}/chats/${chatId}`;
    try {
      // For simplicity, we might just keep chat as a doc with messages array for now
      // or use subcollections. The blueprint says ChatSession is an object with messages array.
      const chatRef = doc(db, path);
      const snap = await getDoc(chatRef);
      const messages = snap.exists() ? snap.data().messages || [] : [];
      messages.push({ ...message, timestamp: new Date().toISOString() });
      
      await setDoc(chatRef, {
        userId,
        messages,
        lastUpdated: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getChatHistory(userId: string, chatId: string) {
    const path = `users/${userId}/chats/${chatId}`;
    try {
      const snap = await getDoc(doc(db, path));
      return snap.exists() ? snap.data() : { messages: [] };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveTask(userId: string, task: any) {
    const path = `users/${userId}/tasks`;
    try {
      const newTask = { 
        ...task, 
        userId,
        status: 'pending',
        createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, path), newTask);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getTasks(userId: string) {
    const path = `users/${userId}/tasks`;
    try {
      const snap = await getDocs(collection(db, path));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
};
