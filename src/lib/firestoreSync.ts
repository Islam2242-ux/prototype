import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AuditLogEntry,
  AutonomousProposal,
  ProjectApp,
  SupportTicket,
  Workspace,
} from '../domain/types';

function clampString(val: string, max: number): string {
  return val.slice(0, max);
}

export async function syncUserProfileToFirestore(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: clampString(user.displayName || 'Pengguna ModulAI', 120),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: clampString(user.displayName || 'Pengguna ModulAI', 120),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWorkspaceToFirestore(workspace: Workspace): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `workspaces/${workspace.id}`;
  const ref = doc(db, 'workspaces', workspace.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: clampString(workspace.name, 120),
        description: clampString(workspace.description, 500),
        memberCount: Math.max(1, Math.min(500, workspace.members.length)),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: workspace.id,
        ownerId: user.uid,
        name: clampString(workspace.name, 120),
        type: workspace.type,
        description: clampString(workspace.description, 500),
        memberCount: Math.max(1, Math.min(500, workspace.members.length)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProjectToFirestore(project: ProjectApp): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `projects/${project.id}`;
  const ref = doc(db, 'projects', project.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: clampString(project.name, 120),
        description: clampString(project.description, 800),
        status: project.status,
        currentVersion: clampString(project.currentVersion, 32),
        selectedModuleIds: project.selectedModuleIds.slice(0, 30),
        targetPlatforms: project.targetPlatforms.slice(0, 6),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: project.id,
        workspaceId: project.workspaceId,
        ownerId: user.uid,
        name: clampString(project.name, 120),
        description: clampString(project.description, 800),
        status: project.status,
        currentVersion: clampString(project.currentVersion, 32),
        selectedModuleIds: project.selectedModuleIds.slice(0, 30),
        targetPlatforms: project.targetPlatforms.slice(0, 6),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function appendAuditLogToFirestore(entry: AuditLogEntry): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `audit_logs/${entry.id}`;
  try {
    await setDoc(doc(db, 'audit_logs', entry.id), {
      id: entry.id,
      ownerId: user.uid,
      actorName: clampString(entry.actorName, 120),
      actorType: entry.actorType,
      action: clampString(entry.action, 200),
      targetType: entry.targetType,
      targetId: clampString(entry.targetId, 128),
      details: clampString(entry.details, 600),
      riskLevel: entry.riskLevel,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveTicketToFirestore(ticket: SupportTicket): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `support_tickets/${ticket.id}`;
  const ref = doc(db, 'support_tickets', ticket.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: ticket.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: ticket.id,
        ownerId: user.uid,
        title: clampString(ticket.title, 160),
        category: clampString(ticket.category, 80),
        userMessage: clampString(ticket.userMessage, 1000),
        aiResponse: clampString(ticket.aiResponse, 2000),
        solutionType: ticket.solutionType,
        status: ticket.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProposalToFirestore(proposal: AutonomousProposal): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `autonomous_proposals/${proposal.id}`;
  const ref = doc(db, 'autonomous_proposals', proposal.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: proposal.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: proposal.id,
        ownerId: user.uid,
        category: proposal.category,
        title: clampString(proposal.title, 180),
        summary: clampString(proposal.summary, 800),
        riskLevel: proposal.riskLevel,
        status: proposal.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserCloudSummary(): Promise<{
  projectCount: number;
  auditCount: number;
} | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    const projSnap = await getDocs(
      query(collection(db, 'projects'), where('ownerId', '==', user.uid), limit(50))
    );
    const auditSnap = await getDocs(
      query(collection(db, 'audit_logs'), where('ownerId', '==', user.uid), limit(50))
    );
    return {
      projectCount: projSnap.size,
      auditCount: auditSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}
