export const LOOKBOOK_SET_SIZE = 5;

export type LookbookPosition = {
  id: string;
  orderIndex: number;
  createdAt?: Date | string;
};

/** Keep stored positions; resolve legacy ties without using mutable photo fields. */
export function positionLookbookItems<T extends LookbookPosition>(items: T[]): (T & { position: number })[] {
  const sorted = [...items].sort((a, b) => {
    const order = a.orderIndex - b.orderIndex;
    if (order) return order;
    const time = new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime();
    if (time) return time;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  let nextPosition = 0;
  return sorted.map((item) => {
    const position = Math.max(nextPosition, item.orderIndex);
    nextPosition = position + 1;
    return { ...item, position };
  });
}

export function groupLookbookSlots<T extends LookbookPosition>(items: T[]): {
  setIndex: number;
  slots: ((T & { position: number }) | null)[];
}[] {
  const sets = new Map<number, ((T & { position: number }) | null)[]>();
  for (const item of positionLookbookItems(items)) {
    const setIndex = Math.floor(item.position / LOOKBOOK_SET_SIZE);
    if (!sets.has(setIndex)) sets.set(setIndex, Array(LOOKBOOK_SET_SIZE).fill(null));
    sets.get(setIndex)![item.position % LOOKBOOK_SET_SIZE] = item;
  }
  return [...sets].map(([setIndex, slots]) => ({ setIndex, slots }));
}
