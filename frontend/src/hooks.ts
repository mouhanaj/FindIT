import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from './api';
import { useToast } from './components/Toast';

// Loads data whenever `key` changes. The previous data stays visible while reloading.
export function useQuery<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setState({ key, data }),
      (error: unknown) => current && setState({ key, error: errorMessage(error) }),
    );
    return () => {
      current = false;
    };
    // `key` identifies what `load` reads
  }, [key, version]);

  return { data: state.data, error: state.error, loading: state.key !== key || (!state.data && !state.error), reload };
}

// Runs a change, shows its result as a message and blocks repeated clicks meanwhile
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await action();
      toast(success);
      return true;
    } catch (error) {
      toast(errorMessage(error), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · FindIt`;
  }, [title]);
}
