"use client";

import { create } from "zustand";

export type AnswerEntry = {
  selectedOption: "A" | "B" | "C" | "D" | null;
  isFlagged: boolean;
};

type AttemptStoreState = {
  attemptId: string | null;
  answers: Record<string, AnswerEntry>;
  dirtyQuestionIds: Record<string, boolean>;
  currentNumber: number;
  isSaving: boolean;
  lastSavedAt: string | null;
  saveError: string | null;
  playedAudioKeys: Record<string, boolean>;
  hydrate: (params: {
    attemptId: string;
    initialAnswers: Record<string, AnswerEntry>;
    lastSavedAt?: string | null;
    dirtyQuestionIds?: Record<string, boolean>;
  }) => void;
  setAnswer: (questionId: string, option: "A" | "B" | "C" | "D" | null) => void;
  toggleFlag: (questionId: string) => void;
  setCurrentNumber: (num: number) => void;
  markSaving: (saving: boolean) => void;
  markSaved: (savedQuestionIds: string[], savedAtIso: string) => void;
  setSaveError: (error: string | null) => void;
  markAudioPlayed: (key: string) => void;
  reset: () => void;
};

export const useAttemptStore = create<AttemptStoreState>((set) => ({
  attemptId: null,
  answers: {},
  dirtyQuestionIds: {},
  currentNumber: 1,
  isSaving: false,
  lastSavedAt: null,
  saveError: null,
  playedAudioKeys: {},

  hydrate: ({ attemptId, initialAnswers, lastSavedAt = null, dirtyQuestionIds = {} }) =>
    set({
      attemptId,
      answers: initialAnswers,
      dirtyQuestionIds,
      currentNumber: 1,
      isSaving: false,
      lastSavedAt,
      saveError: null,
      playedAudioKeys: {},
    }),

  setAnswer: (questionId, option) =>
    set((state) => {
      const prev = state.answers[questionId] ?? {
        selectedOption: null,
        isFlagged: false,
      };
      return {
        answers: {
          ...state.answers,
          [questionId]: { ...prev, selectedOption: option },
        },
        dirtyQuestionIds: {
          ...state.dirtyQuestionIds,
          [questionId]: true,
        },
        saveError: null,
      };
    }),

  toggleFlag: (questionId) =>
    set((state) => {
      const prev = state.answers[questionId] ?? {
        selectedOption: null,
        isFlagged: false,
      };
      return {
        answers: {
          ...state.answers,
          [questionId]: { ...prev, isFlagged: !prev.isFlagged },
        },
        dirtyQuestionIds: {
          ...state.dirtyQuestionIds,
          [questionId]: true,
        },
        saveError: null,
      };
    }),

  setCurrentNumber: (num) => set({ currentNumber: num }),

  markSaving: (saving) => set({ isSaving: saving }),

  markSaved: (savedQuestionIds, savedAtIso) =>
    set((state) => {
      const nextDirty = { ...state.dirtyQuestionIds };
      for (const id of savedQuestionIds) {
        delete nextDirty[id];
      }
      return {
        dirtyQuestionIds: nextDirty,
        isSaving: false,
        lastSavedAt: savedAtIso,
        saveError: null,
      };
    }),

  setSaveError: (error) => set({ isSaving: false, saveError: error }),

  markAudioPlayed: (key) =>
    set((state) => ({
      playedAudioKeys: {
        ...state.playedAudioKeys,
        [key]: true,
      },
    })),

  reset: () =>
    set({
      attemptId: null,
      answers: {},
      dirtyQuestionIds: {},
      currentNumber: 1,
      isSaving: false,
      lastSavedAt: null,
      saveError: null,
      playedAudioKeys: {},
    }),
}));
