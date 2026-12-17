export type UserRole = "STUDENT" | "CR" | "FACULTY" | "ADMIN";
export type UserStatus = "ONLINE" | "IDLE" | "DND" | "OFFLINE";
export type ChannelType = "TEXT" | "VOICE" | "NOTICE";
export type SpaceMemberRole = "OWNER" | "MODERATOR" | "MEMBER";

export interface User {
  id: string;
  name: string;
  email?: string;
  rollNumber: string | null;
  avatarUrl: string | null;
  role: UserRole;
  department: string | null;
  semester: number | null;
  bio: string | null;
  status: UserStatus;
  onboardingComplete: boolean;
  createdAt?: string;
}

export interface SpaceMemberUser extends User {
  spaceRole: SpaceMemberRole;
  joinedAt: string;
}

export interface Channel {
  id: string;
  spaceId: string;
  name: string;
  topic: string | null;
  type: ChannelType;
  category: string;
  isPrivate: boolean;
  position: number;
  unreadCount?: number;
}

export interface VoiceParticipant {
  userId: string;
  socketId: string;
  spaceId: string;
  channelId: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  isMuted: boolean;
  isDeafened: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  joinedAt: number;
}

export interface Space {
  id: string;
  name: string;
  iconUrl: string | null;
  description: string | null;
  inviteCode: string;
  ownerId: string;
  mySpaceRole: SpaceMemberRole;
  memberCount: number;
  channels: Channel[];
  voiceState: Record<string, VoiceParticipant[]>;
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  userIds: string[];
}

export interface PollOption {
  id: string;
  text: string;
  count: number;
  percentage: number;
  voterIds: string[];
}

export interface Poll {
  id: string;
  messageId: string;
  question: string;
  allowMultiple: boolean;
  totalVotes: number;
  totalVoters: number;
  options: PollOption[];
  createdAt: string;
}

export interface ReplyPreview {
  id: string;
  content: string;
  attachmentName: string | null;
  sender: {
    id: string;
    name: string;
    role: UserRole;
  };
}

export interface Message {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  replyToId: string | null;
  isPinned: boolean;
  isEdited: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
  sender: User;
  replyTo: ReplyPreview | null;
  reactions: ReactionSummary[];
  poll: Poll | null;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  replyToId: string | null;
  isEdited: boolean;
  isSystem: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  sender: User;
  receiver: User;
  replyTo: ReplyPreview | null;
  reactions: ReactionSummary[];
}

export interface DMConversation {
  peer: User;
  lastMessage: {
    content: string;
    createdAt: string;
    senderId: string;
  };
  unreadCount: number;
}

export interface NoticeItem {
  id: string;
  content: string;
  createdAt: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  sender: User;
  channel: {
    id: string;
    name: string;
    spaceId: string;
    space: {
      id: string;
      name: string;
    };
  };
}
