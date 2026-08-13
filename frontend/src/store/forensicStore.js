// src/store/forensicStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useForensicStore = create(
  persist(
    (set, get) => ({
      // 1. The Initial State
      sessionData: {
        startTime: null,
        keystrokes: [],
        pasteEvents: 0,
        deleteCount: 0,
      },

      // 2. Start the Clock
      initSession: () => set({
        sessionData: { 
          startTime: Date.now(), 
          keystrokes: [], 
          pasteEvents: 0, 
          deleteCount: 0 
        }
      }),

      // 3. The High-Speed Logger
      recordKeystroke: (key, type = 'type') => set((state) => {
        const timestamp = Date.now();
        let newPasteCount = state.sessionData.pasteEvents;
        let newDeleteCount = state.sessionData.deleteCount;

        if (type === 'paste') newPasteCount++;
        if (key === 'Backspace' || key === 'Delete') newDeleteCount++;

        return {
          sessionData: {
            ...state.sessionData,
            pasteEvents: newPasteCount,
            deleteCount: newDeleteCount,
            keystrokes: [
              ...state.sessionData.keystrokes,
              { key, timestamp, type }
            ]
          }
        };
      }),

      // 4. Retrieve data for the backend
      getForensicPayload: () => get().sessionData
    }),
    {
      name: 'writeverify-cache', // The secret name stored in the browser's local cache
    }
  )
);

export default useForensicStore;