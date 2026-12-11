import {
  collection,
  deleteDoc,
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
import { db, handleFirestoreError, OperationType } from './firebase';
import type { Assessment, Student, Submission, TeacherProfile } from '../types';

function cleanUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

// --- Teacher Profile ---
export async function ensureTeacherProfile(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<TeacherProfile> {
  const ref = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }
    const payload = cleanUndefined({
      uid: params.uid,
      email: params.email,
      displayName: params.displayName || 'Tifa Wisanti, S.Pd., M.Pd.',
      schoolName: 'SMP Islam Bustanul Ulum Pakusari',
      nip: '',
      defaultKktp: 75,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
    return {
      uid: params.uid,
      email: params.email,
      displayName: payload.displayName,
      schoolName: payload.schoolName,
      nip: '',
      defaultKktp: 75,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateTeacherProfile(
  uid: string,
  updates: Pick<TeacherProfile, 'displayName' | 'schoolName' | 'nip' | 'defaultKktp'>
) {
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(
      ref,
      cleanUndefined({
        displayName: updates.displayName,
        schoolName: updates.schoolName ?? '',
        nip: updates.nip ?? '',
        defaultKktp: Number(updates.defaultKktp ?? 75),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Assessments ---
export async function listAssessments(teacherUid: string): Promise<Assessment[]> {
  const path = 'assessments';
  try {
    const q = query(collection(db, path), where('teacherUid', '==', teacherUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Assessment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessment(
  assessment: Omit<Assessment, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `assessments/${assessment.id}`;
  const ref = doc(db, 'assessments', assessment.id);
  try {
    if (isNew) {
      await setDoc(
        ref,
        cleanUndefined({
          ...assessment,
          durationMinutes: Math.round(assessment.durationMinutes || 120),
          mcCount: 40,
          essayCount: 5,
          mcMaxScore: 40,
          essayMaxScore: 30,
          totalMaxScore: 70,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        cleanUndefined({
          title: assessment.title,
          subject: assessment.subject,
          gradeLevel: assessment.gradeLevel,
          academicYear: assessment.academicYear,
          teacherName: assessment.teacherName,
          schoolName: assessment.schoolName ?? '',
          durationMinutes: Math.round(assessment.durationMinutes || 120),
          kktp: Number(assessment.kktp ?? 75),
          isConfirmed: Boolean(assessment.isConfirmed),
          sourceExamFileName: assessment.sourceExamFileName ?? '',
          sourceRubricFileName: assessment.sourceRubricFileName ?? '',
          extractionWarnings: assessment.extractionWarnings ?? [],
          mcQuestions: assessment.mcQuestions,
          essayQuestions: assessment.essayQuestions,
          ljkConfig: assessment.ljkConfig,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeAssessment(assessmentId: string): Promise<void> {
  const path = `assessments/${assessmentId}`;
  try {
    await deleteDoc(doc(db, 'assessments', assessmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Students ---
export async function listStudents(teacherUid: string): Promise<Student[]> {
  const path = 'students';
  try {
    const q = query(collection(db, path), where('teacherUid', '==', teacherUid), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Student)
      .sort((a, b) => a.className.localeCompare(b.className) || a.absentNumber - b.absentNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudent(
  student: Omit<Student, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `students/${student.id}`;
  const ref = doc(db, 'students', student.id);
  try {
    if (isNew) {
      await setDoc(
        ref,
        cleanUndefined({
          id: student.id,
          teacherUid: student.teacherUid,
          name: student.name.trim(),
          className: student.className.trim(),
          absentNumber: Math.max(1, Math.round(Number(student.absentNumber) || 1)),
          nis: student.nis?.trim() || '',
          nisn: student.nisn?.trim() || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        cleanUndefined({
          name: student.name.trim(),
          className: student.className.trim(),
          absentNumber: Math.max(1, Math.round(Number(student.absentNumber) || 1)),
          nis: student.nis?.trim() || '',
          nisn: student.nisn?.trim() || '',
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeStudent(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Submissions ---
export async function listSubmissions(teacherUid: string, assessmentId: string): Promise<Submission[]> {
  const path = 'submissions';
  try {
    const q = query(
      collection(db, path),
      where('teacherUid', '==', teacherUid),
      where('assessmentId', '==', assessmentId),
      limit(250)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Submission);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSubmission(
  submission: Omit<Submission, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `submissions/${submission.id}`;
  const ref = doc(db, 'submissions', submission.id);
  try {
    const mcAnswers = submission.mcAnswers.slice(0, 40);
    while (mcAnswers.length < 40) mcAnswers.push('');

    if (isNew) {
      await setDoc(
        ref,
        cleanUndefined({
          id: submission.id,
          teacherUid: submission.teacherUid,
          assessmentId: submission.assessmentId,
          studentId: submission.studentId,
          studentName: submission.studentName,
          className: submission.className,
          absentNumber: Math.round(submission.absentNumber),
          nis: submission.nis || '',
          mcAnswers,
          mcCorrectCount: Math.round(submission.mcCorrectCount),
          mcScore: Math.round(submission.mcScore),
          mcSheetImagePath: submission.mcSheetImagePath ?? '',
          essaySheetImagePaths: (submission.essaySheetImagePaths ?? []).slice(0, 5),
          essayResults: submission.essayResults,
          essayScore: Number(submission.essayScore),
          totalScore: Number(submission.totalScore),
          finalGrade: Number(submission.finalGrade),
          teacherNotes: submission.teacherNotes ?? '',
          gradingStatus: submission.gradingStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        cleanUndefined({
          studentName: submission.studentName,
          className: submission.className,
          absentNumber: Math.round(submission.absentNumber),
          nis: submission.nis || '',
          mcAnswers,
          mcCorrectCount: Math.round(submission.mcCorrectCount),
          mcScore: Math.round(submission.mcScore),
          mcSheetImagePath: submission.mcSheetImagePath ?? '',
          essaySheetImagePaths: (submission.essaySheetImagePaths ?? []).slice(0, 5),
          essayResults: submission.essayResults,
          essayScore: Number(submission.essayScore),
          totalScore: Number(submission.totalScore),
          finalGrade: Number(submission.finalGrade),
          teacherNotes: submission.teacherNotes ?? '',
          gradingStatus: submission.gradingStatus,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeSubmission(submissionId: string): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
