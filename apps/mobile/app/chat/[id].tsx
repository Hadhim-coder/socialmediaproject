import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatMessage } from '@vybe/shared';
import { GlassCard, SkeletonLoader, VybeButton, VybeText } from '../../src/components/ui';
import { messagesApi } from '../../src/services/messages.api';
import { getVybeSocket } from '../../src/services/socket';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

const QUICK_REACTIONS = ['❤️', '🔥', '😂', '👍', '✨'];

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = String(id || '');
  const router = useRouter();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id || '');

  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [selectedMsg, setSelectedMsg] = useState<ChatMessage | null>(null);
  const [partnerTyping, setPartnerTyping] = useState(false);

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const threadQuery = useQuery({
    queryKey: ['chat-thread', conversationId],
    queryFn: () => messagesApi.getThread(conversationId, 60),
    enabled: Boolean(conversationId),
  });

  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: ['conversations'] });
  }, [conversationId, queryClient]);

  useEffect(() => {
    const socket = getVybeSocket();
    if (!socket || !conversationId) return;

    socket.emit('conversation:join', conversationId);

    const onNew = (msg: ChatMessage) => {
      if (msg.conversationId !== conversationId) return;
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        if (old.messages.some((m) => m.id === msg.id)) return old;
        return { ...old, messages: [...old.messages, msg] };
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    const onUpdate = (msg: ChatMessage) => {
      if (msg.conversationId !== conversationId) return;
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          messages: old.messages.map((m) => (m.id === msg.id ? msg : m)),
        };
      });
    };

    const onTyping = (payload: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (payload.conversationId === conversationId && payload.userId !== currentUserId) {
        setPartnerTyping(payload.isTyping);
      }
    };

    const onRead = (payload: { conversationId: string; readByUserId: string }) => {
      if (payload.conversationId !== conversationId) return;
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          messages: old.messages.map((m) =>
            m.readByUserIds.includes(payload.readByUserId)
              ? m
              : { ...m, readByUserIds: [...m.readByUserIds, payload.readByUserId] },
          ),
        };
      });
    };

    socket.on('message:new', onNew);
    socket.on('message:updated', onUpdate);
    socket.on('message:deleted', onUpdate);
    socket.on('message:reaction', onUpdate);
    socket.on('typing:update', onTyping);
    socket.on('conversation:read', onRead);

    return () => {
      socket.emit('conversation:leave', conversationId);
      socket.off('message:new', onNew);
      socket.off('message:updated', onUpdate);
      socket.off('message:deleted', onUpdate);
      socket.off('message:reaction', onUpdate);
      socket.off('typing:update', onTyping);
      socket.off('conversation:read', onRead);
    };
  }, [conversationId, currentUserId, queryClient]);

  const sendMutation = useMutation({
    mutationFn: (text: string) =>
      messagesApi.sendMessage(conversationId, {
        type: 'text',
        text,
        replyToMessageId: replyTo?.id,
      }),
    onSuccess: (res) => {
      setDraft('');
      setReplyTo(null);
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        if (old.messages.some((m) => m.id === res.message.id)) return old;
        return { ...old, messages: [...old.messages, res.message] };
      });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ messageId, text }: { messageId: string; text: string }) =>
      messagesApi.editMessage(messageId, text),
    onSuccess: (res) => {
      setDraft('');
      setEditingMsg(null);
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          messages: old.messages.map((m) => (m.id === res.message.id ? res.message : m)),
        };
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (messageId: string) => messagesApi.deleteMessage(messageId),
    onSuccess: (res) => {
      setSelectedMsg(null);
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          messages: old.messages.map((m) => (m.id === res.message.id ? res.message : m)),
        };
      });
    },
  });

  const reactMutation = useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: string; emoji: string }) =>
      messagesApi.reactToMessage(messageId, emoji),
    onSuccess: (res) => {
      setSelectedMsg(null);
      queryClient.setQueryData(['chat-thread', conversationId], (old: typeof threadQuery.data) => {
        if (!old) return old;
        return {
          ...old,
          messages: old.messages.map((m) => (m.id === res.message.id ? res.message : m)),
        };
      });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: () => messagesApi.acceptRequest(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat-thread', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const blockMutation = useMutation({
    mutationFn: () => messagesApi.blockConversation(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      router.back();
    },
  });

  const handleDraftChange = (val: string) => {
    setDraft(val);
    const socket = getVybeSocket();
    if (!socket || !conversationId) return;

    socket.emit('typing:start', { conversationId });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId });
    }, 1400);
  };

  const handleSubmit = () => {
    const text = draft.trim();
    if (!text) return;
    const socket = getVybeSocket();
    socket?.emit('typing:stop', { conversationId });

    if (editingMsg) {
      editMutation.mutate({ messageId: editingMsg.id, text });
    } else {
      sendMutation.mutate(text);
    }
  };

  const conversation = threadQuery.data?.conversation;
  const messages = threadQuery.data?.messages || [];
  const isIncomingRequest =
    conversation?.status === 'request' && conversation.requestedBy !== currentUserId;

  const confirmBlock = () => {
    Alert.alert(
      'Block User',
      `Block ${conversation?.partner.displayName || 'this user'}? You will no longer receive messages from them.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Block', style: 'destructive', onPress: () => blockMutation.mutate() },
      ],
    );
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMine = item.senderId === currentUserId;
    const isReadByPartner =
      isMine &&
      conversation?.partner.userId &&
      item.readByUserIds.includes(conversation.partner.userId);

    return (
      <Pressable
        onLongPress={() => setSelectedMsg(item)}
        style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowTheirs]}
      >
        {isMine ? (
          <LinearGradient
            colors={[...theme.gradients.brand]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.bubbleMine]}
          >
            {item.replyTo && (
              <View style={styles.replyBoxMine}>
                <VybeText variant="micro" color="white" style={{ opacity: 0.85 }} numberOfLines={1}>
                  {item.replyTo.text}
                </VybeText>
              </View>
            )}
            <VybeText
              variant="body"
              color="white"
              style={item.isDeleted ? { fontStyle: 'italic', opacity: 0.75 } : undefined}
            >
              {item.text}
            </VybeText>
            <View style={styles.metaLine}>
              {item.isEdited && !item.isDeleted && (
                <VybeText variant="micro" color="white" style={{ opacity: 0.75, marginRight: 6 }}>
                  edited
                </VybeText>
              )}
              <Ionicons
                name={isReadByPartner ? 'checkmark-done' : 'checkmark'}
                size={14}
                color={isReadByPartner ? '#FFFFFF' : 'rgba(255,255,255,0.72)'}
              />
            </View>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.bubble,
              styles.bubbleTheirs,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.glassBorder,
              },
            ]}
          >
            {item.replyTo && (
              <View
                style={[
                  styles.replyBoxTheirs,
                  { borderLeftColor: theme.colors.primary, backgroundColor: theme.colors.surface },
                ]}
              >
                <VybeText variant="micro" color="secondary" numberOfLines={1}>
                  {item.replyTo.text}
                </VybeText>
              </View>
            )}
            <VybeText
              variant="body"
              style={item.isDeleted ? { fontStyle: 'italic', opacity: 0.65 } : undefined}
            >
              {item.text}
            </VybeText>
            {item.isEdited && !item.isDeleted && (
              <VybeText variant="micro" color="muted" style={{ marginTop: 4 }}>
                edited
              </VybeText>
            )}
          </View>
        )}

        {item.reactions.length > 0 && (
          <View
            style={[
              styles.reactionsPill,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.glassBorder,
                alignSelf: isMine ? 'flex-end' : 'flex-start',
              },
            ]}
          >
            <VybeText variant="caption">
              {item.reactions.map((r) => r.emoji).join(' ')}
            </VybeText>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom', 'left', 'right']}>
        {/* Chat Header */}
        <View
          style={[
            styles.header,
            { borderBottomColor: theme.colors.borderSubtle, backgroundColor: theme.colors.surface },
          ]}
        >
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
          </Pressable>

          {conversation?.partner.avatarUrl ? (
            <Image source={{ uri: conversation.partner.avatarUrl }} style={styles.headerAvatar} />
          ) : (
            <View
              style={[styles.headerAvatarFallback, { backgroundColor: theme.colors.surfaceElevated }]}
            >
              <Ionicons name="person" size={18} color={theme.colors.textMuted} />
            </View>
          )}

          <View style={styles.headerMeta}>
            <View style={styles.headerNameRow}>
              <VybeText variant="bodySemiBold" numberOfLines={1}>
                {conversation?.partner.displayName || 'Chat'}
              </VybeText>
              {conversation?.partner.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={theme.colors.primary}
                  style={{ marginLeft: 5 }}
                />
              )}
            </View>
            <VybeText variant="caption" color={partnerTyping ? 'brand' : 'secondary'}>
              {partnerTyping
                ? 'typing...'
                : conversation?.partner.isOnline
                  ? 'Active now'
                  : conversation?.partner.coarseCity || `@${conversation?.partner.username || 'vybe'}`}
            </VybeText>
          </View>

          <Pressable onPress={confirmBlock} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="shield-outline" size={20} color={theme.colors.textMuted} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        >
          {/* Incoming Message Request Banner */}
          {isIncomingRequest && (
            <GlassCard style={styles.requestBanner}>
              <VybeText variant="bodySemiBold">Message Request</VybeText>
              <VybeText variant="caption" color="secondary" style={{ marginTop: 4, marginBottom: 12 }}>
                {conversation?.partner.displayName} wants to connect with you.
              </VybeText>
              <View style={styles.requestBtns}>
                <VybeButton
                  label="Accept"
                  fullWidth={false}
                  loading={acceptMutation.isPending}
                  onPress={() => acceptMutation.mutate()}
                  style={{ flex: 1, height: 42 }}
                />
                <VybeButton
                  label="Block"
                  variant="glass"
                  fullWidth={false}
                  onPress={confirmBlock}
                  style={{ flex: 1, height: 42 }}
                />
              </View>
            </GlassCard>
          )}

          {/* Message List */}
          {threadQuery.isLoading ? (
            <View style={styles.loadingWrap}>
              <SkeletonLoader width="65%" height={48} borderRadius={18} />
              <SkeletonLoader width="55%" height={48} borderRadius={18} style={{ alignSelf: 'flex-end' }} />
              <SkeletonLoader width="72%" height={60} borderRadius={18} />
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <VybeText variant="body" color="secondary" style={{ textAlign: 'center' }}>
                    Start the conversation — send a message below or long-press any message to
                    reply or react.
                  </VybeText>
                </View>
              }
            />
          )}

          {/* Composer Bar (Message Field) */}
          <View
            style={[
              styles.composerContainer,
              {
                backgroundColor: theme.colors.surface,
                borderTopColor: theme.colors.borderSubtle,
              },
            ]}
          >
            {(replyTo || editingMsg) && (
              <View
                style={[
                  styles.contextBar,
                  { backgroundColor: theme.colors.surfaceElevated, borderLeftColor: theme.colors.primary },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <VybeText variant="micro" color="brand">
                    {editingMsg ? 'EDITING MESSAGE' : 'REPLYING TO'}
                  </VybeText>
                  <VybeText variant="caption" color="secondary" numberOfLines={1}>
                    {(editingMsg || replyTo)?.text}
                  </VybeText>
                </View>
                <Pressable
                  onPress={() => {
                    setReplyTo(null);
                    setEditingMsg(null);
                    if (editingMsg) setDraft('');
                  }}
                >
                  <Ionicons name="close" size={18} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            )}

            <View style={styles.inputRow}>
              <View
                style={[
                  styles.inputFieldWrap,
                  {
                    backgroundColor: theme.colors.surfaceInput,
                    borderColor: theme.colors.glassBorder,
                  },
                ]}
              >
                <TextInput
                  placeholder="Write a message..."
                  placeholderTextColor={theme.colors.textMuted}
                  value={draft}
                  onChangeText={handleDraftChange}
                  multiline
                  maxLength={2000}
                  style={[styles.textInput, { color: theme.colors.textPrimary }]}
                />
              </View>

              <Pressable
                onPress={handleSubmit}
                disabled={!draft.trim() || sendMutation.isPending || editMutation.isPending}
                style={{ opacity: draft.trim() ? 1 : 0.45 }}
              >
                <LinearGradient
                  colors={[...theme.gradients.brand]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sendBtn}
                >
                  <Ionicons
                    name={editingMsg ? 'checkmark' : 'send'}
                    size={19}
                    color="#FFFFFF"
                  />
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Long-Press Message Actions Modal */}
      <Modal
        visible={Boolean(selectedMsg)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMsg(null)}
      >
        {selectedMsg && (
          <Pressable style={styles.actionBackdrop} onPress={() => setSelectedMsg(null)}>
            <GlassCard style={styles.actionSheet}>
              <View style={styles.emojiBar}>
                {QUICK_REACTIONS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => reactMutation.mutate({ messageId: selectedMsg.id, emoji })}
                    style={[styles.emojiBtn, { backgroundColor: theme.colors.surfaceElevated }]}
                  >
                    <VybeText variant="h2">{emoji}</VybeText>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={() => {
                  setReplyTo(selectedMsg);
                  setEditingMsg(null);
                  setSelectedMsg(null);
                }}
                style={styles.sheetOption}
              >
                <Ionicons name="return-up-back-outline" size={20} color={theme.colors.textPrimary} />
                <VybeText variant="bodyMedium" style={styles.sheetOptionText}>
                  Reply
                </VybeText>
              </Pressable>

              {selectedMsg.senderId === currentUserId && !selectedMsg.isDeleted && (
                <>
                  <Pressable
                    onPress={() => {
                      setEditingMsg(selectedMsg);
                      setReplyTo(null);
                      setDraft(selectedMsg.text);
                      setSelectedMsg(null);
                    }}
                    style={styles.sheetOption}
                  >
                    <Ionicons name="create-outline" size={20} color={theme.colors.textPrimary} />
                    <VybeText variant="bodyMedium" style={styles.sheetOptionText}>
                      Edit message
                    </VybeText>
                  </Pressable>

                  <Pressable
                    onPress={() => deleteMutation.mutate(selectedMsg.id)}
                    style={styles.sheetOption}
                  >
                    <Ionicons name="trash-outline" size={20} color={theme.colors.danger} />
                    <VybeText variant="bodyMedium" color="danger" style={styles.sheetOptionText}>
                      Delete message
                    </VybeText>
                  </Pressable>
                </>
              )}
            </GlassCard>
          </Pressable>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 4,
  },
  headerAvatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flex: 1,
    marginLeft: 10,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestBanner: {
    margin: 14,
    marginBottom: 4,
  },
  requestBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  loadingWrap: {
    flex: 1,
    padding: 18,
    gap: 14,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 10,
  },
  emptyWrap: {
    padding: 28,
    alignItems: 'center',
  },
  msgRow: {
    maxWidth: '80%',
  },
  msgRowMine: {
    alignSelf: 'flex-end',
  },
  msgRowTheirs: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bubbleMine: {
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    borderBottomLeftRadius: 6,
    borderWidth: 1,
  },
  replyBoxMine: {
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255,255,255,0.65)',
    paddingLeft: 8,
    marginBottom: 6,
  },
  replyBoxTheirs: {
    borderLeftWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 6,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  reactionsPill: {
    marginTop: -6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  composerContainer: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 10,
    borderLeftWidth: 3,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  inputFieldWrap: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderRadius: 23,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  textInput: {
    fontSize: 15,
    paddingVertical: 10,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  actionSheet: {
    gap: 8,
  },
  emojiBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  emojiBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  sheetOptionText: {
    marginLeft: 12,
  },
});
