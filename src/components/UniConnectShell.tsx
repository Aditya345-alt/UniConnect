"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ArrowRight, Megaphone, Menu } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSocket } from "@/contexts/SocketContext";
import { useCall } from "@/contexts/CallContext";
import { apiFetch } from "@/lib/api";
import {
  Channel,
  DMConversation,
  NoticeItem,
  Space,
  SpaceMemberUser,
  User,
  UserStatus,
} from "@/types";
import { CampusSpaceRail } from "./layout/CampusSpaceRail";
import { ChannelsSidebar } from "./layout/ChannelsSidebar";
import { MembersSidebar } from "./layout/MembersSidebar";
import { DMProfileSidebar } from "./layout/DMProfileSidebar";
import { MobileBottomNav, MobileNavTab } from "./layout/MobileBottomNav";
import { ChatArea } from "./chat/ChatArea";
import { CallStage } from "./call/CallStage";
import { IncomingCallOverlay } from "./call/IncomingCallOverlay";
import { MemberProfileModal } from "./modals/MemberProfileModal";
import { CreateSpaceModal } from "./modals/CreateSpaceModal";
import { CreateChannelModal } from "./modals/CreateChannelModal";
import { UserSettingsModal } from "./modals/UserSettingsModal";
import { AdminPanelModal } from "./modals/AdminPanelModal";
import { GlobalSearchModal } from "./modals/GlobalSearchModal";
import { Avatar } from "./ui/Avatar";
import { RoleBadge } from "./ui/RoleBadge";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import { useKeyboardOpen } from "@/hooks/useKeyboardOpen";
import { formatTime } from "@/lib/utils";

export function UniConnectShell() {
  const searchParams = useSearchParams();
  const initialSpaceParam = searchParams.get("spaceId");

  const { user, token } = useAuth();
  const { socket, voiceStateBySpace } = useSocket();
  const { activeCall, isMinimized, startDMCall } = useCall();

  const [spaces, setSpaces] = useState<Space[]>([]);
  const [activeView, setActiveView] = useState<"space" | "home" | "notices">("space");
  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activeDmPeer, setActiveDmPeer] = useState<User | null>(null);

  const [spaceMembers, setSpaceMembers] = useState<SpaceMemberUser[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [dmConversations, setDmConversations] = useState<DMConversation[]>([]);
  const [noticesFeed, setNoticesFeed] = useState<NoticeItem[]>([]);
  const [unreadNotices, setUnreadNotices] = useState(0);
  const [noticeBanner, setNoticeBanner] = useState<{
    spaceName: string;
    senderName: string;
    preview: string;
  } | null>(null);

  const [showDesktopMembers, setShowDesktopMembers] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileMembersOpen, setMobileMembersOpen] = useState(false);
  const [selectedProfileUser, setSelectedProfileUser] = useState<User | null>(null);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const isKeyboardOpen = useKeyboardOpen();
  const activeChannelIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeChannelIdRef.current = activeChannelId;
  }, [activeChannelId]);

  const activeSpace = spaces.find((s) => s.id === activeSpaceId) || null;
  const activeChannel =
    activeSpace?.channels.find((c) => c.id === activeChannelId) || null;

  const loadWorkspace = useCallback(async () => {
    if (!token) return;
    const [spacesRes, usersRes, dmRes, noticesRes] = await Promise.all([
      apiFetch<{ spaces: Space[] }>("/api/spaces"),
      apiFetch<{ users: User[] }>("/api/users"),
      apiFetch<{ conversations: DMConversation[] }>("/api/dms/conversations"),
      apiFetch<{ notices: NoticeItem[] }>("/api/spaces/notices/feed"),
    ]);

    setSpaces(spacesRes.spaces);
    setAllUsers(usersRes.users);
    setDmConversations(dmRes.conversations);
    setNoticesFeed(noticesRes.notices);

    if (spacesRes.spaces.length > 0 && !activeSpaceId) {
      const target =
        (initialSpaceParam &&
          spacesRes.spaces.find((s) => s.id === initialSpaceParam)) ||
        spacesRes.spaces[0];
      setActiveSpaceId(target.id);
      const firstText =
        target.channels.find((c) => c.type === "TEXT") || target.channels[0];
      if (firstText) setActiveChannelId(firstText.id);
    }
  }, [activeSpaceId, initialSpaceParam, token]);

  useEffect(() => {
    if (user && token) {
      loadWorkspace().catch(() => {});
    }
  }, [user, token, loadWorkspace]);

  useEffect(() => {
    if (!activeSpaceId || !token) {
      setSpaceMembers([]);
      return;
    }
    apiFetch<{ members: SpaceMemberUser[] }>(`/api/spaces/${activeSpaceId}/members`)
      .then((res) => setSpaceMembers(res.members))
      .catch(() => {});
  }, [activeSpaceId, token]);

  useEffect(() => {
    if (!socket || !user) return;

    const onPresence = (data: { userId: string; status: UserStatus }) => {
      setSpaceMembers((prev) =>
        prev.map((m) => (m.id === data.userId ? { ...m, status: data.status } : m))
      );
      setAllUsers((prev) =>
        prev.map((u) => (u.id === data.userId ? { ...u, status: data.status } : u))
      );
      setActiveDmPeer((prev) =>
        prev && prev.id === data.userId ? { ...prev, status: data.status } : prev
      );
    };

    const onUserUpdated = (data: { user: User }) => {
      setSpaceMembers((prev) =>
        prev.map((m) => (m.id === data.user.id ? { ...m, ...data.user } : m))
      );
      setAllUsers((prev) => {
        const exists = prev.some((u) => u.id === data.user.id);
        return exists
          ? prev.map((u) => (u.id === data.user.id ? data.user : u))
          : [...prev, data.user];
      });
    };

    const onChannelCreated = (data: { spaceId: string; channel: Channel }) => {
      setSpaces((prev) =>
        prev.map((sp) =>
          sp.id === data.spaceId
            ? {
                ...sp,
                channels: sp.channels.some((c) => c.id === data.channel.id)
                  ? sp.channels
                  : [...sp.channels, { ...data.channel, unreadCount: 0 }],
              }
            : sp
        )
      );
    };

    const onUnreadBump = (data: { spaceId: string; channelId: string; senderId: string }) => {
      if (data.senderId === user.id) return;
      if (activeChannelIdRef.current === data.channelId) return;

      setSpaces((prev) =>
        prev.map((sp) =>
          sp.id === data.spaceId
            ? {
                ...sp,
                channels: sp.channels.map((ch) =>
                  ch.id === data.channelId
                    ? { ...ch, unreadCount: (ch.unreadCount || 0) + 1 }
                    : ch
                ),
              }
            : sp
        )
      );
    };

    const onNoticeNew = (data: {
      spaceId: string;
      spaceName: string;
      channelId: string;
      message: NoticeItem;
    }) => {
      setUnreadNotices((c) => c + 1);
      setNoticeBanner({
        spaceName: data.spaceName,
        senderName: data.message.sender.name,
        preview: data.message.content,
      });
      setTimeout(() => setNoticeBanner(null), 6000);
      apiFetch<{ notices: NoticeItem[] }>("/api/spaces/notices/feed")
        .then((r) => setNoticesFeed(r.notices))
        .catch(() => {});
    };

    socket.on("presence:update", onPresence);
    socket.on("user:updated", onUserUpdated);
    socket.on("channel:created", onChannelCreated);
    socket.on("space:unread-bump", onUnreadBump);
    socket.on("notice:new", onNoticeNew);

    return () => {
      socket.off("presence:update", onPresence);
      socket.off("user:updated", onUserUpdated);
      socket.off("channel:created", onChannelCreated);
      socket.off("space:unread-bump", onUnreadBump);
      socket.off("notice:new", onNoticeNew);
    };
  }, [socket, user]);

  const swipeHandlers = useSwipeGesture({
    onSwipeRight: () => {
      if (mobileMembersOpen) setMobileMembersOpen(false);
      else setMobileLeftOpen(true);
    },
    onSwipeLeft: () => {
      if (mobileLeftOpen) setMobileLeftOpen(false);
      else if (activeView === "space") setMobileMembersOpen(true);
    },
  });

  if (!user) return null;

  const clearChannelUnread = (spaceId: string, channelId: string) => {
    setSpaces((prev) =>
      prev.map((sp) =>
        sp.id === spaceId
          ? {
              ...sp,
              channels: sp.channels.map((c) =>
                c.id === channelId ? { ...c, unreadCount: 0 } : c
              ),
            }
          : sp
      )
    );
  };

  const handleSelectSpace = (space: Space) => {
    setActiveView("space");
    setActiveSpaceId(space.id);
    const defaultChannel =
      space.channels.find((c) => c.type === "TEXT") || space.channels[0] || null;
    setActiveChannelId(defaultChannel?.id || null);
    if (defaultChannel) {
      clearChannelUnread(space.id, defaultChannel.id);
    }
    socket?.emit("space:join", space.id);
  };

  const handleSelectHome = () => {
    setActiveView("home");
    if (!activeDmPeer) {
      const firstPartner =
        dmConversations[0]?.peer || allUsers.find((u) => u.id !== user.id) || null;
      setActiveDmPeer(firstPartner);
    }
  };

  const handleOpenDmWithUser = (target: User) => {
    setActiveView("home");
    setActiveDmPeer(target);
    setMobileLeftOpen(false);
  };

  const mobileTab: MobileNavTab =
    activeView === "notices"
      ? "notices"
      : activeView === "home"
      ? "dms"
      : settingsOpen
      ? "profile"
      : "spaces";

  const handleMobileNavSelect = (tab: MobileNavTab) => {
    if (tab === "spaces") {
      setActiveView("space");
      setMobileLeftOpen(true);
    } else if (tab === "dms") {
      handleSelectHome();
      setMobileLeftOpen(true);
    } else if (tab === "notices") {
      setActiveView("notices");
      setUnreadNotices(0);
      setMobileLeftOpen(false);
      setMobileMembersOpen(false);
    } else if (tab === "profile") {
      setSettingsOpen(true);
    }
  };

  const showFullCallStage = Boolean(activeCall && !isMinimized);

  return (
    <div
      className="h-[100dvh] w-full flex flex-col bg-[#121214] overflow-hidden select-none sm:select-auto"
      {...swipeHandlers}
    >
      <AnimatePresence>
        {noticeBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-3 right-3 z-[60] max-w-sm glass-panel rounded-xl p-3.5 shadow-2xl border border-amber-400/40"
          >
            <div className="flex items-start gap-2.5">
              <Megaphone className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-300">
                  Official Notice • {noticeBanner.spaceName}
                </p>
                <p className="text-xs text-[#f2f3f5] font-medium mt-0.5">
                  {noticeBanner.senderName}
                </p>
                <p className="text-xs text-[#b5bac1] line-clamp-2 mt-0.5">
                  {noticeBanner.preview}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <IncomingCallOverlay />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <div className="hidden md:flex min-h-0">
          <CampusSpaceRail
            spaces={spaces}
            activeView={activeView}
            activeSpaceId={activeSpaceId}
            unreadNoticeCount={unreadNotices}
            userRole={user.role}
            onSelectHome={handleSelectHome}
            onSelectSpace={handleSelectSpace}
            onOpenCreateSpace={() => setCreateSpaceOpen(true)}
            onOpenSearch={() => setGlobalSearchOpen(true)}
            onOpenAdminPanel={() => setAdminPanelOpen(true)}
          />
          <ChannelsSidebar
            mode={activeView}
            space={activeSpace}
            activeChannelId={activeChannelId}
            voiceState={activeSpace ? voiceStateBySpace[activeSpace.id] || activeSpace.voiceState : {}}
            dmConversations={dmConversations}
            allUsers={allUsers}
            activeDmPeerId={activeDmPeer?.id || null}
            currentUser={user}
            unreadNotices={unreadNotices}
            onSelectChannel={(ch) => {
              setActiveView("space");
              setActiveChannelId(ch.id);
              if (activeSpace) clearChannelUnread(activeSpace.id, ch.id);
            }}
            onSelectDmPeer={handleOpenDmWithUser}
            onOpenCreateChannel={() => setCreateChannelOpen(true)}
            onOpenCreateSpace={() => setCreateSpaceOpen(true)}
            onOpenNotices={() => {
              setActiveView("notices");
              setUnreadNotices(0);
            }}
            onOpenSearch={() => setGlobalSearchOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>

        {/* Mobile Left Slide-Over Drawer */}
        <AnimatePresence>
          {mobileLeftOpen && (
            <div className="md:hidden fixed inset-0 z-40 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileLeftOpen(false)}
                className="absolute inset-0 bg-black/65 backdrop-blur-xs"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="relative z-10 flex h-full max-w-[88vw]"
              >
                <CampusSpaceRail
                  spaces={spaces}
                  activeView={activeView}
                  activeSpaceId={activeSpaceId}
                  unreadNoticeCount={unreadNotices}
                  userRole={user.role}
                  onSelectHome={handleSelectHome}
                  onSelectSpace={handleSelectSpace}
                  onOpenCreateSpace={() => {
                    setMobileLeftOpen(false);
                    setCreateSpaceOpen(true);
                  }}
                  onOpenSearch={() => {
                    setMobileLeftOpen(false);
                    setGlobalSearchOpen(true);
                  }}
                  onOpenAdminPanel={() => {
                    setMobileLeftOpen(false);
                    setAdminPanelOpen(true);
                  }}
                />
                <ChannelsSidebar
                  mode={activeView}
                  space={activeSpace}
                  activeChannelId={activeChannelId}
                  voiceState={
                    activeSpace ? voiceStateBySpace[activeSpace.id] || activeSpace.voiceState : {}
                  }
                  dmConversations={dmConversations}
                  allUsers={allUsers}
                  activeDmPeerId={activeDmPeer?.id || null}
                  currentUser={user}
                  unreadNotices={unreadNotices}
                  onSelectChannel={(ch) => {
                    setActiveView("space");
                    setActiveChannelId(ch.id);
                    if (activeSpace) clearChannelUnread(activeSpace.id, ch.id);
                    setMobileLeftOpen(false);
                  }}
                  onSelectDmPeer={handleOpenDmWithUser}
                  onOpenCreateChannel={() => {
                    setMobileLeftOpen(false);
                    setCreateChannelOpen(true);
                  }}
                  onOpenCreateSpace={() => {
                    setMobileLeftOpen(false);
                    setCreateSpaceOpen(true);
                  }}
                  onOpenNotices={() => {
                    setActiveView("notices");
                    setUnreadNotices(0);
                    setMobileLeftOpen(false);
                  }}
                  onOpenSearch={() => {
                    setMobileLeftOpen(false);
                    setGlobalSearchOpen(true);
                  }}
                  onOpenSettings={() => {
                    setMobileLeftOpen(false);
                    setSettingsOpen(true);
                  }}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Chat / Call Stage */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#1a1a1e]">
          {showFullCallStage ? (
            <CallStage
              splitChatSlot={
                activeCall?.mode === "dm" && activeCall.peer ? (
                  <ChatArea
                    mode="dm"
                    dmPeer={activeCall.peer}
                    currentUser={user}
                    compactHeader
                    onSelectUser={setSelectedProfileUser}
                  />
                ) : activeChannel ? (
                  <ChatArea
                    mode="channel"
                    channel={activeChannel}
                    currentUser={user}
                    compactHeader
                    onSelectUser={setSelectedProfileUser}
                  />
                ) : null
              }
            />
          ) : activeView === "notices" ? (
            <div className="flex-1 flex flex-col min-h-0">
              <header className="h-12 px-4 border-b border-black/25 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileLeftOpen(true)}
                    className="md:hidden p-1.5 rounded-lg text-[#b5bac1] hover:text-white"
                  >
                    <Menu className="w-5 h-5" />
                  </button>
                  <Bell className="w-5 h-5 text-amber-400" />
                  <h1 className="text-sm sm:text-base font-bold text-[#f2f3f5]">
                    Verified Campus Notices
                  </h1>
                </div>
              </header>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {noticesFeed.length === 0 ? (
                  <p className="text-xs text-[#949ba4] text-center py-12">
                    No official notices posted yet.
                  </p>
                ) : (
                  noticesFeed.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl bg-[#121214] border border-amber-500/20 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar name={n.sender.name} avatarUrl={n.sender.avatarUrl} size="sm" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#f2f3f5]">
                                {n.sender.name}
                              </span>
                              <RoleBadge role={n.sender.role} compact />
                            </div>
                            <p className="text-[10px] text-[#949ba4]">
                              {n.channel.space.name} • #{n.channel.name} • {formatTime(n.createdAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const sp = spaces.find((s) => s.id === n.channel.spaceId);
                            if (sp) {
                              setActiveSpaceId(sp.id);
                              setActiveChannelId(n.channel.id);
                              setActiveView("space");
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5865f2] hover:underline"
                        >
                          Open <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm text-[#dbdee1] whitespace-pre-wrap leading-relaxed">
                        {n.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : activeView === "home" ? (
            <ChatArea
              mode="dm"
              dmPeer={activeDmPeer}
              currentUser={user}
              onOpenLeftDrawer={() => setMobileLeftOpen(true)}
              onOpenMembersDrawer={() => setMobileMembersOpen(true)}
              onSelectUser={setSelectedProfileUser}
            />
          ) : (
            <ChatArea
              mode="channel"
              channel={activeChannel}
              currentUser={user}
              onOpenLeftDrawer={() => setMobileLeftOpen(true)}
              onOpenMembersDrawer={() => setMobileMembersOpen(true)}
              onToggleDesktopMembers={() => setShowDesktopMembers((v) => !v)}
              onOpenCreateSpace={() => setCreateSpaceOpen(true)}
              onSelectUser={setSelectedProfileUser}
            />
          )}
        </main>

        {activeView === "space" && activeSpace && showDesktopMembers && !showFullCallStage && (
          <div className="hidden lg:flex min-h-0">
            <MembersSidebar members={spaceMembers} onSelectMember={setSelectedProfileUser} />
          </div>
        )}

        {activeView === "home" && activeDmPeer && !showFullCallStage && (
          <div className="hidden lg:flex min-h-0">
            <DMProfileSidebar
              peer={activeDmPeer}
              onVoiceCall={(m) => startDMCall(m, "audio")}
              onVideoCall={(m) => startDMCall(m, "video")}
              onViewFullProfile={setSelectedProfileUser}
            />
          </div>
        )}

        <AnimatePresence>
          {mobileMembersOpen &&
            !showFullCallStage &&
            ((activeView === "space" && activeSpace) ||
              (activeView === "home" && activeDmPeer)) && (
            <div className="lg:hidden fixed inset-0 z-40 flex justify-end">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMembersOpen(false)}
                className="absolute inset-0 bg-black/65 backdrop-blur-xs"
              />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="relative z-10 flex h-full"
              >
                {activeView === "home" && activeDmPeer ? (
                  <DMProfileSidebar
                    peer={activeDmPeer}
                    onVoiceCall={(m) => {
                      setMobileMembersOpen(false);
                      startDMCall(m, "audio");
                    }}
                    onVideoCall={(m) => {
                      setMobileMembersOpen(false);
                      startDMCall(m, "video");
                    }}
                    onViewFullProfile={(m) => {
                      setMobileMembersOpen(false);
                      setSelectedProfileUser(m);
                    }}
                  />
                ) : (
                  <MembersSidebar
                    members={spaceMembers}
                    onSelectMember={(m) => {
                      setMobileMembersOpen(false);
                      setSelectedProfileUser(m);
                    }}
                  />
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {!isKeyboardOpen && (
        <MobileBottomNav
          activeTab={mobileTab}
          unreadNotices={unreadNotices}
          onSelectTab={handleMobileNavSelect}
        />
      )}

      <MemberProfileModal
        member={selectedProfileUser}
        currentUserId={user.id}
        onClose={() => setSelectedProfileUser(null)}
        onMessage={handleOpenDmWithUser}
        onVoiceCall={(m) => startDMCall(m, "audio")}
        onVideoCall={(m) => startDMCall(m, "video")}
      />

      <CreateSpaceModal
        open={createSpaceOpen}
        onClose={() => setCreateSpaceOpen(false)}
        onSpaceAdded={(sp) => {
          setSpaces((prev) => (prev.some((s) => s.id === sp.id) ? prev : [...prev, sp]));
          handleSelectSpace(sp);
        }}
      />

      {activeSpace && (
        <CreateChannelModal
          open={createChannelOpen}
          spaceId={activeSpace.id}
          userRole={user.role}
          onClose={() => setCreateChannelOpen(false)}
          onChannelCreated={(ch) => {
            setSpaces((prev) =>
              prev.map((sp) =>
                sp.id === activeSpace.id
                  ? {
                      ...sp,
                      channels: sp.channels.some((c) => c.id === ch.id)
                        ? sp.channels
                        : [...sp.channels, { ...ch, unreadCount: 0 }],
                    }
                  : sp
              )
            );
            if (ch.type !== "VOICE") {
              setActiveChannelId(ch.id);
            }
          }}
        />
      )}

      <UserSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <AdminPanelModal
        open={adminPanelOpen}
        currentUserId={user.id}
        onClose={() => setAdminPanelOpen(false)}
        onOpenCreateSpace={() => setCreateSpaceOpen(true)}
      />

      <GlobalSearchModal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        onSelectUser={setSelectedProfileUser}
        onJumpToChannel={(spaceId, channelId) => {
          setActiveSpaceId(spaceId);
          setActiveChannelId(channelId);
          setActiveView("space");
        }}
      />
    </div>
  );
}
