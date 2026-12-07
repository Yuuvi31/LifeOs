export interface Subject {
  id: string;
  name: string;
  color: string;
  icon?: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string; // HTML or Markdown string from Tiptap
  subjectIds: string[];
  tags: string[];
  pinned?: boolean;
  isDaily?: boolean;
  dailyDate?: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
}

export type CalendarEventType = "Study Block" | "Deadline" | "Exam / Contest" | "Personal";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  subjectId?: string;
  type: CalendarEventType;
  completed: boolean;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Flashcard {
  id: string;
  noteId: string;
  noteTitle: string;
  question: string;
  answer: string;
}

export interface ResumeEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  location?: string;
  bullets: { id: string; text: string; enabledIn: string[] }[];
  enabledIn: string[];
}

export interface ResumeData {
  profiles: { id: string; name: string }[];
  activeProfileId: string;
  header: {
    name: string;
    email: string;
    phone: string;
    location: string;
    github: string;
    linkedin: string;
    website: string;
  };
  education: ResumeEntry[];
  experience: ResumeEntry[];
  projects: ResumeEntry[];
  skills: { id: string; category: string; items: string; enabledIn: string[] }[];
  achievements: { id: string; text: string; enabledIn: string[] }[];
}

export interface UserSettings {
  codeforcesHandle: string;
  theme: "light" | "dark";
  pomodoroMinutes: number;
}

export interface ActivityDay {
  date: string; // YYYY-MM-DD
  notesEdited: number;
  focusSessions: number;
}

export type SyncState = "Synced" | "Encrypting" | "Offline";
