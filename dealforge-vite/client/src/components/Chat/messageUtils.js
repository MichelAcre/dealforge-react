const compareIds = (left, right) => {
  try {
    const leftId = BigInt(left ?? 0);
    const rightId = BigInt(right ?? 0);
    return leftId === rightId ? 0 : leftId < rightId ? -1 : 1;
  } catch {
    return String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true });
  }
};

const epochMicroseconds = (value) => {
  const timestamp = String(value ?? "");
  const milliseconds = Date.parse(timestamp);
  if (!Number.isFinite(milliseconds)) return null;
  const fraction = timestamp.match(/[.,](\d+)/)?.[1] ?? "";
  const subMillisecondMicros = Number(`${fraction}000000`.slice(3, 6));
  return BigInt(milliseconds) * 1000n + BigInt(subMillisecondMicros);
};

export const compareMessages = (left, right) => {
  const leftTime = epochMicroseconds(left.createdAt || left.receivedAt);
  const rightTime = epochMicroseconds(right.createdAt || right.receivedAt);
  if (leftTime !== null && rightTime !== null && leftTime !== rightTime) {
    return leftTime < rightTime ? -1 : 1;
  }
  return compareIds(left.id, right.id);
};

export const mergeMessages = (current, incoming) => {
  const byId = new Map();
  for (const message of current) byId.set(String(message.id), message);
  for (const message of incoming) byId.set(String(message.id), message);
  return [...byId.values()].sort(compareMessages);
};

export const cursorForMessage = (message) => message ? ({
  createdAt: message.createdAt || message.receivedAt,
  id: String(message.id),
}) : null;
