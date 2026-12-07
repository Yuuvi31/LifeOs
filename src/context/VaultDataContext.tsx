"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { collection, doc, getDocs, setDoc, deleteDoc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { encryptJson, decryptJson, EncryptedPayload } from "@/lib/crypto";
import { useAuth } from "@/context/AuthContext";
import type {
  Subject,
  Note,
  ResumeData,
  UserSettings,
  ActivityDay,
  SyncState,
  CalendarEvent,
  Flashcard,
  SubjectItem,
  CanvasData,
  GoalItem,
} from "@/lib/types";

const DEFAULT_SETTINGS: UserSettings = {
  codeforcesHandle: "",
  theme: "light",
  pomodoroMinutes: 25,
};

const DEFAULT_RESUME: ResumeData = {
  profiles: [{ id: "swe", name: "Software Engineer" }],
  activeProfileId: "swe",
  header: {
    name: "Yuvraj",
    email: "yuvraj@example.com",
    phone: "+91 98765 43210",
    location: "India",
    github: "github.com/Yuuvi31",
    linkedin: "linkedin.com/in/yuvraj",
    website: "",
  },
  education: [],
  experience: [],
  projects: [],
  skills: [],
  achievements: [],
};

interface VaultDataContextValue {
  subjects: Subject[];
  notes: Note[];
  events: CalendarEvent[];
  flashcards: Flashcard[];
  subjectItems: SubjectItem[];
  canvases: CanvasData[];
  goals: GoalItem[];
  resume: ResumeData;
  settings: UserSettings;
  activity: Record<string, ActivityDay>;
  syncState: SyncState;
  dataLoading: boolean;
  saveSubject: (subject: Subject) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  saveNote: (note: Note) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  saveEvent: (event: CalendarEvent) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  saveFlashcard: (card: Flashcard) => Promise<void>;
  saveSubjectItem: (item: SubjectItem) => Promise<void>;
  deleteSubjectItem: (id: string) => Promise<void>;
  saveCanvas: (canvas: CanvasData) => Promise<void>;
  saveGoal: (goal: GoalItem) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  saveResume: (data: ResumeData) => Promise<void>;
  saveSettings: (data: UserSettings) => Promise<void>;
  recordActivity: (type: "note" | "focus") => Promise<void>;
}

const VaultDataContext = createContext<VaultDataContextValue | null>(null);

export function VaultDataProvider({ children }: { children: React.ReactNode }) {
  const { user, vaultKey } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [subjectItems, setSubjectItems] = useState<SubjectItem[]>([]);
  const [canvases, setCanvases] = useState<CanvasData[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [resume, setResume] = useState<ResumeData>(DEFAULT_RESUME);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [activity, setActivity] = useState<Record<string, ActivityDay>>({});
  const [syncState, setSyncState] = useState<SyncState>("Synced");
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    if (!user || !vaultKey) {
      setSubjects([]);
      setNotes([]);
      return;
    }

    let cancelled = false;
    const loadAll = async () => {
      setDataLoading(true);
      try {
        const uid = user.uid;
        const [subSnap, noteSnap, evSnap, fcSnap, siSnap, cvSnap, glSnap, resSnap, setSnap, actSnap] = await Promise.all([
          getDocs(collection(db, "users", uid, "subjects")),
          getDocs(collection(db, "users", uid, "notes")),
          getDocs(collection(db, "users", uid, "events")),
          getDocs(collection(db, "users", uid, "flashcards")),
          getDocs(collection(db, "users", uid, "subjectItems")),
          getDocs(collection(db, "users", uid, "canvases")),
          getDocs(collection(db, "users", uid, "goals")),
          getDoc(doc(db, "users", uid, "meta", "resume")),
          getDoc(doc(db, "users", uid, "meta", "settings")),
          getDoc(doc(db, "users", uid, "meta", "activity")),
        ]);

        const decList = async <T,>(snap: typeof subSnap): Promise<T[]> => {
          const out: T[] = [];
          for (const d of snap.docs) {
            try {
              out.push(await decryptJson<T>(d.data() as EncryptedPayload, vaultKey));
            } catch { /* skip */ }
          }
          return out;
        };

        const [decSubjects, decNotes, decEvents, decFc, decSi, decCv, decGl] = await Promise.all([
          decList<Subject>(subSnap),
          decList<Note>(noteSnap),
          decList<CalendarEvent>(evSnap),
          decList<Flashcard>(fcSnap),
          decList<SubjectItem>(siSnap),
          decList<CanvasData>(cvSnap),
          decList<GoalItem>(glSnap),
        ]);

        if (cancelled) return;
        setSubjects(decSubjects.sort((a, b) => a.createdAt - b.createdAt));
        setNotes(decNotes.sort((a, b) => b.updatedAt - a.updatedAt));
        setEvents(decEvents.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)));
        setFlashcards(decFc);
        setSubjectItems(decSi);
        setCanvases(decCv);
        setGoals(decGl);

        if (resSnap.exists()) {
          try {
            setResume(await decryptJson<ResumeData>(resSnap.data() as EncryptedPayload, vaultKey));
          } catch { /* use default */ }
        }
        if (setSnap.exists()) {
          try {
            setSettings(await decryptJson<UserSettings>(setSnap.data() as EncryptedPayload, vaultKey));
          } catch { /* use default */ }
        }
        if (actSnap.exists()) {
          try {
            setActivity(await decryptJson<Record<string, ActivityDay>>(actSnap.data() as EncryptedPayload, vaultKey));
          } catch { /* use default */ }
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [user, vaultKey]);

  const saveSubject = useCallback(async (subject: Subject) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setSubjects((prev) => {
      const idx = prev.findIndex((s) => s.id === subject.id);
      return idx >= 0 ? prev.map((s) => (s.id === subject.id ? subject : s)) : [...prev, subject];
    });
    const payload = await encryptJson(subject, vaultKey);
    await setDoc(doc(db, "users", user.uid, "subjects", subject.id), payload);
    setSyncState("Synced");
  }, [user, vaultKey]);

  const deleteSubject = useCallback(async (id: string) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    await deleteDoc(doc(db, "users", user.uid, "subjects", id));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveNote = useCallback(async (note: Note) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === note.id);
      const next = exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev];
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
    const payload = await encryptJson(note, vaultKey);
    await setDoc(doc(db, "users", user.uid, "notes", note.id), payload);
    setSyncState("Synced");
  }, [user, vaultKey]);

  const deleteNote = useCallback(async (id: string) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await deleteDoc(doc(db, "users", user.uid, "notes", id));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveEvent = useCallback(async (event: CalendarEvent) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === event.id);
      const next = exists ? prev.map((e) => (e.id === event.id ? event : e)) : [...prev, event];
      return next.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
    });
    const payload = await encryptJson(event, vaultKey);
    await setDoc(doc(db, "users", user.uid, "events", event.id), payload);
    setSyncState("Synced");
  }, [user, vaultKey]);

  const deleteEvent = useCallback(async (id: string) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await deleteDoc(doc(db, "users", user.uid, "events", id));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveFlashcard = useCallback(async (card: Flashcard) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setFlashcards((prev) => {
      const exists = prev.some((c) => c.id === card.id);
      return exists ? prev.map((c) => (c.id === card.id ? card : c)) : [...prev, card];
    });
    await setDoc(doc(db, "users", user.uid, "flashcards", card.id), await encryptJson(card, vaultKey));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveSubjectItem = useCallback(async (item: SubjectItem) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setSubjectItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item];
    });
    await setDoc(doc(db, "users", user.uid, "subjectItems", item.id), await encryptJson(item, vaultKey));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const deleteSubjectItem = useCallback(async (id: string) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setSubjectItems((prev) => prev.filter((i) => i.id !== id));
    await deleteDoc(doc(db, "users", user.uid, "subjectItems", id));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveCanvas = useCallback(async (canvas: CanvasData) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setCanvases((prev) => {
      const exists = prev.some((c) => c.id === canvas.id);
      return exists ? prev.map((c) => (c.id === canvas.id ? canvas : c)) : [...prev, canvas];
    });
    await setDoc(doc(db, "users", user.uid, "canvases", canvas.id), await encryptJson(canvas, vaultKey));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveGoal = useCallback(async (goal: GoalItem) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setGoals((prev) => {
      const exists = prev.some((g) => g.id === goal.id);
      return exists ? prev.map((g) => (g.id === goal.id ? goal : g)) : [...prev, goal];
    });
    await setDoc(doc(db, "users", user.uid, "goals", goal.id), await encryptJson(goal, vaultKey));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const deleteGoal = useCallback(async (id: string) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setGoals((prev) => prev.filter((g) => g.id !== id));
    await deleteDoc(doc(db, "users", user.uid, "goals", id));
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveResume = useCallback(async (data: ResumeData) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setResume(data);
    const payload = await encryptJson(data, vaultKey);
    await setDoc(doc(db, "users", user.uid, "meta", "resume"), payload);
    setSyncState("Synced");
  }, [user, vaultKey]);

  const saveSettings = useCallback(async (data: UserSettings) => {
    if (!user || !vaultKey) return;
    setSyncState("Encrypting");
    setSettings(data);
    const payload = await encryptJson(data, vaultKey);
    await setDoc(doc(db, "users", user.uid, "meta", "settings"), payload);
    setSyncState("Synced");
  }, [user, vaultKey]);

  const recordActivity = useCallback(async (type: "note" | "focus") => {
    if (!user || !vaultKey) return;
    const today = new Date().toISOString().slice(0, 10);
    setActivity((prev) => {
      const cur = prev[today] || { date: today, notesEdited: 0, focusSessions: 0 };
      const updated = {
        ...prev,
        [today]: {
          ...cur,
          notesEdited: cur.notesEdited + (type === "note" ? 1 : 0),
          focusSessions: cur.focusSessions + (type === "focus" ? 1 : 0),
        },
      };
      encryptJson(updated, vaultKey).then((payload) => {
        setDoc(doc(db, "users", user.uid, "meta", "activity"), payload);
      });
      return updated;
    });
  }, [user, vaultKey]);

  return (
    <VaultDataContext.Provider
      value={{
        subjects,
        notes,
        events,
        flashcards,
        subjectItems,
        canvases,
        goals,
        resume,
        settings,
        activity,
        syncState,
        dataLoading,
        saveSubject,
        deleteSubject,
        saveNote,
        deleteNote,
        saveEvent,
        deleteEvent,
        saveFlashcard,
        saveSubjectItem,
        deleteSubjectItem,
        saveCanvas,
        saveGoal,
        deleteGoal,
        saveResume,
        saveSettings,
        recordActivity,
      }}
    >
      {children}
    </VaultDataContext.Provider>
  );
}

export function useVaultData() {
  const ctx = useContext(VaultDataContext);
  if (!ctx) throw new Error("useVaultData must be used inside VaultDataProvider");
  return ctx;
}
