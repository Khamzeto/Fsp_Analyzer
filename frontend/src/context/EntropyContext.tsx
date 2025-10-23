import React, { createContext, useContext, useReducer, ReactNode } from 'react';

export interface EntropyState {
  isCollecting: boolean;
  collectedData: number[];
  processedData: number[];
  generatedData: number[];
  analysisResults: any;
  history: any[];
  settings: {
    sources: string[];
    duration: number;
    targetBytes: number;
  };
}

export interface EntropyAction {
  type: string;
  payload?: any;
}

const initialState: EntropyState = {
  isCollecting: false,
  collectedData: [],
  processedData: [],
  generatedData: [],
  analysisResults: null,
  history: [],
  settings: {
    sources: ['microphone', 'camera', 'mouse', 'keyboard', 'system'],
    duration: 30000,
    targetBytes: 1024 * 1024,
  },
};

function entropyReducer(state: EntropyState, action: EntropyAction): EntropyState {
  switch (action.type) {
    case 'START_COLLECTION':
      return {
        ...state,
        isCollecting: true,
        collectedData: [],
      };
    case 'STOP_COLLECTION':
      return {
        ...state,
        isCollecting: false,
      };
    case 'UPDATE_COLLECTED_DATA':
      return {
        ...state,
        collectedData: action.payload,
      };
    case 'UPDATE_PROCESSED_DATA':
      return {
        ...state,
        processedData: action.payload,
      };
    case 'UPDATE_GENERATED_DATA':
      return {
        ...state,
        generatedData: action.payload,
      };
    case 'UPDATE_ANALYSIS_RESULTS':
      return {
        ...state,
        analysisResults: action.payload,
      };
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };
    case 'ADD_TO_HISTORY':
      return {
        ...state,
        history: [action.payload, ...state.history],
      };
    case 'CLEAR_DATA':
      return {
        ...state,
        collectedData: [],
        processedData: [],
        generatedData: [],
        analysisResults: null,
      };
    default:
      return state;
  }
}

const EntropyContext = createContext<{
  state: EntropyState;
  dispatch: React.Dispatch<EntropyAction>;
} | null>(null);

export function EntropyProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(entropyReducer, initialState);

  return (
    <EntropyContext.Provider value={{ state, dispatch }}>
      {children}
    </EntropyContext.Provider>
  );
}

export function useEntropy() {
  const context = useContext(EntropyContext);
  if (!context) {
    throw new Error('useEntropy must be used within an EntropyProvider');
  }
  return context;
}
