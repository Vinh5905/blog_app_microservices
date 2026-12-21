import { useEffect, useState } from 'react';

export default function useResource(load) {
  const [result, set] = useState({});
  const [version, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    set({});
    load()
      .then((data) => {
        if (active) set({ data });
      })
      .catch((error) => {
        if (active) set({ error: error.response?.status || 500 });
      });
    return () => {
      active = false;
    };
  }, [load, version]);
  return { ...result, retry: () => refresh((v) => v + 1) };
}
