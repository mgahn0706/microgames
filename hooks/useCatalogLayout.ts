import { useEffect, useRef, useState } from "react";

export function useCatalogLayout(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  const columns =
    width >= 960
      ? Math.max(10, Math.floor(width / 130))
      : Math.max(1, Math.floor((width + 4) / 146));
  const rowHeight = width >= 960 ? 38 : 46;
  const requiredRows = Math.ceil(count / columns);
  const needsPages = requiredRows * rowHeight > height + 4;
  const rows = Math.max(
    1,
    needsPages ? Math.floor((height + 4 - 40) / rowHeight) : requiredRows,
  );
  const pageSize = columns * rows;
  const pages = Math.ceil(count / pageSize);
  return { ref, columns, rows, pageSize, pages };
}
