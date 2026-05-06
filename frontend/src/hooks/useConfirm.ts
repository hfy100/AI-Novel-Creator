import { useState, useCallback } from 'react';

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  onConfirm: (() => void) | null;
}

export function useConfirm() {
  const [state, setState] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    onConfirm: null,
  });

  const confirm = useCallback((title: string, description: string): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setState({
        open: true,
        title,
        description,
        onConfirm: () => {
          resolve(true);
          setState((prev) => ({ ...prev, open: false }));
        },
      });
    });
  }, []);

  const cancel = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
  }, []);

  return {
    ...state,
    confirm,
    cancel,
  };
}
