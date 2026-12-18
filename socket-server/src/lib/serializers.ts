import { Prisma } from "@prisma/client";

// Minimal non-PII user projection for chat messages, DMs, member lists, and search
export const userPublicSelect = {
  id: true,
  name: true,
  rollNumber: true,
  avatarUrl: true,
  role: true,
  department: true,
  semester: true,
  bio: true,
  status: true,
  onboardingComplete: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

// Private projection (includes email) strictly for self (/api/users/me) and Admin Panel (/api/admin/*)
export const userPrivateSelect = {
  ...userPublicSelect,
  email: true,
} satisfies Prisma.UserSelect;

export const messageInclude = {
  sender: { select: userPublicSelect },
  replyTo: {
    select: {
      id: true,
      content: true,
      attachmentName: true,
      sender: { select: { id: true, name: true, role: true } },
    },
  },
  reactions: {
    select: { id: true, emoji: true, userId: true },
  },
  poll: {
    include: {
      votes: { select: { userId: true, optionId: true } },
    },
  },
} satisfies Prisma.MessageInclude;

export const dmInclude = {
  sender: { select: userPublicSelect },
  receiver: { select: userPublicSelect },
  replyTo: {
    select: {
      id: true,
      content: true,
      attachmentName: true,
      sender: { select: { id: true, name: true, role: true } },
    },
  },
  reactions: {
    select: { id: true, emoji: true, userId: true },
  },
} satisfies Prisma.DirectMessageInclude;

export interface ReactionSummary {
  emoji: string;
  count: number;
  userIds: string[];
}

export function groupReactions(
  reactions: Array<{ emoji: string; userId: string }>
): ReactionSummary[] {
  const map = new Map<string, string[]>();
  for (const r of reactions) {
    const existing = map.get(r.emoji) || [];
    existing.push(r.userId);
    map.set(r.emoji, existing);
  }
  return Array.from(map.entries()).map(([emoji, userIds]) => ({
    emoji,
    count: userIds.length,
    userIds,
  }));
}

export interface PollOptionInput {
  id: string;
  text: string;
}

export function formatPoll(
  poll: {
    id: string;
    messageId: string;
    question: string;
    options: Prisma.JsonValue;
    allowMultiple: boolean;
    createdAt: Date;
    votes: Array<{ userId: string; optionId: string }>;
  } | null
) {
  if (!poll) return null;
  const rawOptions = Array.isArray(poll.options)
    ? (poll.options as unknown as PollOptionInput[])
    : [];
  const totalVoters = new Set(poll.votes.map((v) => v.userId)).size;
  const totalVotes = poll.votes.length;

  const options = rawOptions.map((opt) => {
    const voterIds = poll.votes
      .filter((v) => v.optionId === opt.id)
      .map((v) => v.userId);
    const count = voterIds.length;
    const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    return {
      id: opt.id,
      text: opt.text,
      count,
      percentage,
      voterIds,
    };
  });

  return {
    id: poll.id,
    messageId: poll.messageId,
    question: poll.question,
    allowMultiple: poll.allowMultiple,
    totalVotes,
    totalVoters,
    options,
    createdAt: poll.createdAt,
  };
}

export function serializeMessage(
  msg: Prisma.MessageGetPayload<{ include: typeof messageInclude }>
) {
  return {
    id: msg.id,
    channelId: msg.channelId,
    senderId: msg.senderId,
    content: msg.content,
    attachmentUrl: msg.attachmentUrl,
    attachmentName: msg.attachmentName,
    attachmentType: msg.attachmentType,
    attachmentSize: msg.attachmentSize,
    replyToId: msg.replyToId,
    isPinned: msg.isPinned,
    isEdited: msg.isEdited,
    isSystem: msg.isSystem,
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
    sender: msg.sender,
    replyTo: msg.replyTo,
    reactions: groupReactions(msg.reactions),
    poll: formatPoll(msg.poll),
  };
}

export function serializeDM(
  dm: Prisma.DirectMessageGetPayload<{ include: typeof dmInclude }>
) {
  return {
    id: dm.id,
    senderId: dm.senderId,
    receiverId: dm.receiverId,
    content: dm.content,
    attachmentUrl: dm.attachmentUrl,
    attachmentName: dm.attachmentName,
    attachmentType: dm.attachmentType,
    attachmentSize: dm.attachmentSize,
    replyToId: dm.replyToId,
    isEdited: dm.isEdited,
    isSystem: dm.isSystem,
    readAt: dm.readAt,
    createdAt: dm.createdAt,
    updatedAt: dm.updatedAt,
    sender: dm.sender,
    receiver: dm.receiver,
    replyTo: dm.replyTo,
    reactions: groupReactions(dm.reactions),
  };
}
