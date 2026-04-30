import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { MemoryCommit, MemoryBranch, Skill } from "../types";

export const braingitService = {
  async getCommits(userId: string): Promise<MemoryCommit[]> {
    const path = `users/${userId}/commits`;
    try {
      const snap = await getDocs(query(collection(db, path), orderBy('timestamp', 'desc')));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as MemoryCommit));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getBranches(userId: string): Promise<MemoryBranch[]> {
    const path = `users/${userId}/branches`;
    try {
      const snap = await getDocs(collection(db, path));
      const branches = snap.docs.map(d => ({ id: d.id, ...d.data() } as MemoryBranch));
      if (branches.length === 0) {
        return [{ id: 'main', name: 'main', headCommitId: '', createdAt: new Date().toISOString() }];
      }
      return branches;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getHeadCommitId(userId: string): Promise<string> {
    const branches = await this.getBranches(userId);
    const currentBranchName = localStorage.getItem(`braingit_${userId}_current_branch`) || 'main';
    const branch = branches.find(b => b.name === currentBranchName);
    return branch?.headCommitId || '';
  },

  async getCurrentState(userId: string): Promise<MemoryCommit['state'] | null> {
    const headId = await this.getHeadCommitId(userId);
    if (!headId) return null;
    
    const path = `users/${userId}/commits/${headId}`;
    try {
      const snap = await getDoc(doc(db, path));
      return snap.exists() ? snap.data().state as MemoryCommit['state'] : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async commit(userId: string, message: string, newState: MemoryCommit['state']): Promise<MemoryCommit> {
    const headId = await this.getHeadCommitId(userId);
    const commitPath = `users/${userId}/commits`;
    
    try {
      const newCommit = {
        parentId: headId || null,
        message,
        timestamp: new Date().toISOString(),
        state: newState
      };
      
      const docRef = await addDoc(collection(db, commitPath), newCommit);
      const commitWithId = { id: docRef.id, ...newCommit };

      // Update current branch head
      const branches = await this.getBranches(userId);
      const currentBranchName = localStorage.getItem(`braingit_${userId}_current_branch`) || 'main';
      let branch = branches.find(b => b.name === currentBranchName);
      
      const branchPath = `users/${userId}/branches`;
      if (branch) {
        await setDoc(doc(db, `${branchPath}/${branch.id}`), { headCommitId: docRef.id }, { merge: true });
      } else {
        await addDoc(collection(db, branchPath), {
          name: currentBranchName,
          headCommitId: docRef.id,
          createdAt: serverTimestamp()
        });
      }

      return commitWithId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, commitPath);
    }
  },

  async branch(userId: string, name: string): Promise<MemoryBranch> {
    const headId = await this.getHeadCommitId(userId);
    const path = `users/${userId}/branches`;
    
    try {
      const newBranch = {
        name,
        headCommitId: headId,
        createdAt: new Date().toISOString()
      };
      
      const docRef = await addDoc(collection(db, path), newBranch);
      return { id: docRef.id, ...newBranch };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async checkout(userId: string, branchName: string) {
    localStorage.setItem(`braingit_${userId}_current_branch`, branchName);
  },

  async rollback(userId: string) {
    const headId = await this.getHeadCommitId(userId);
    if (!headId) return;

    const commitPath = `users/${userId}/commits/${headId}`;
    try {
      const currentCommitSnap = await getDoc(doc(db, commitPath));
      if (currentCommitSnap.exists() && currentCommitSnap.data().parentId) {
        const parentId = currentCommitSnap.data().parentId;
        
        const branches = await this.getBranches(userId);
        const currentBranchName = localStorage.getItem(`braingit_${userId}_current_branch`) || 'main';
        const branch = branches.find(b => b.name === currentBranchName);
        
        if (branch) {
          const branchRef = doc(db, `users/${userId}/branches/${branch.id}`);
          await updateDoc(branchRef, { headCommitId: parentId });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, commitPath);
    }
  },

  async merge(userId: string, sourceBranchName: string, targetBranchName: string) {
    const branches = await this.getBranches(userId);
    const source = branches.find(b => b.name === sourceBranchName);
    const target = branches.find(b => b.name === targetBranchName);
    
    if (source && target) {
      const sourceSnap = await getDoc(doc(db, `users/${userId}/commits/${source.headCommitId}`));
      if (sourceSnap.exists()) {
        const sourceState = sourceSnap.data().state;
        return this.commit(userId, `Merged ${sourceBranchName} into ${targetBranchName}`, sourceState);
      }
    }
    return null;
  }
};
