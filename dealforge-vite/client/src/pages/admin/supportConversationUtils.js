const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const epochMicroseconds = (value) => {
  const timestamp = String(value ?? "");
  const milliseconds = Date.parse(timestamp);
  if (!Number.isFinite(milliseconds)) return null;
  const fraction = timestamp.match(/[.,](\d+)/)?.[1] ?? "";
  return BigInt(milliseconds) * 1000n + BigInt(Number(`${fraction}000000`.slice(3, 6)));
};

const compareIdsDesc = (left, right) => {
  try {
    const leftId = BigInt(left ?? 0);
    const rightId = BigInt(right ?? 0);
    return leftId === rightId ? 0 : leftId > rightId ? -1 : 1;
  } catch {
    return String(right ?? "").localeCompare(String(left ?? ""), undefined, { numeric: true });
  }
};

export const sortConversations = (rows) => [...rows].sort((left, right) => {
  const leftTime = epochMicroseconds(left.lastMessageAt);
  const rightTime = epochMicroseconds(right.lastMessageAt);
  if (leftTime !== null && rightTime !== null && leftTime !== rightTime) {
    return leftTime > rightTime ? -1 : 1;
  }
  return compareIdsDesc(left.lastMessageId, right.lastMessageId);
});

export const mergeConversationRows = (current, incoming) => {
  const byUser = new Map(current.map((conversation) => [conversation.userId, conversation]));
  for (const conversation of incoming) {
    const previous = byUser.get(conversation.userId);
    if (!previous || sortConversations([previous, conversation])[0] === conversation) {
      byUser.set(conversation.userId, { ...previous, ...conversation });
    }
  }
  return sortConversations([...byUser.values()]);
};

export const validConversation = (conversation) =>
  Boolean(
    conversation &&
      UUID_PATTERN.test(conversation.userId || "") &&
      conversation.roomId === `support:${conversation.userId}`,
  );

export const conversationFromMessage = (message, existing = null) => ({
  userId: message.userId,
  roomId: `support:${message.userId}`,
  author: message.conversationAuthor || existing?.author || message.author || "Conta removida",
  role: message.conversationRole ?? existing?.role ?? null,
  lastMessage: message.text,
  lastMessageAt: message.receivedAt || message.createdAt,
  lastMessageId: String(message.id ?? "0"),
  lastSenderId: message.senderId,
});

export const upsertConversationMessage = (current, message, search = "") => {
  if (!message?.userId || !UUID_PATTERN.test(message.userId)) return current;
  const existing = current.find((item) => item.userId === message.userId);
  const entry = conversationFromMessage(message, existing);
  const query = String(search).trim().toLowerCase();
  if (query && !`${entry.author} ${entry.lastMessage}`.toLowerCase().includes(query)) {
    return current.filter((item) => item.userId !== message.userId);
  }
  return mergeConversationRows(current, [entry]);
};
