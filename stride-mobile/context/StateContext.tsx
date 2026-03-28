import React, { createContext, useContext } from "react";
import { useAppState } from "../hooks/useAppState";
import { useTaskActions } from "../hooks/useTaskActions";
import { useHabitActions } from "../hooks/useHabitActions";
import { useCourseActions } from "../hooks/useCourseActions";
import { useFolderActions } from "../hooks/useFolderActions";
import { useNoteActions } from "../hooks/useNoteActions";
import { useStats } from "../hooks/useStats";
import * as AppData from "../config/appData";

const StateContext = createContext<any>(null);

export const StateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const state = useAppState(AppData);
  const taskActions = useTaskActions(state);
  const habitActions = useHabitActions(state);
  const courseActions = useCourseActions(state);
  const folderActions = useFolderActions(state, courseActions, habitActions);
  const noteActions = useNoteActions(state);
  const stats = useStats(state);

  const value = {
    ...state,
    ...taskActions,
    ...habitActions,
    ...courseActions,
    ...folderActions,
    ...noteActions,
    stats,
  };

  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
};

export const useApp = () => {
  const context = useContext(StateContext);
  if (!context) throw new Error("useApp must be used within a StateProvider");
  return context;
};
