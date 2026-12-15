import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface ChatRoom {
  id: string;
  roomType: 'general' | 'team' | 'private_admin' | 'admin_only';
  nameAr: string;
  nameEn: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  messageType: 'text' | 'image' | 'file' | 'voice';
  body: string;
  mediaUrl: string;
  createdAt: string;
}

export const chatService = {
  async getRooms(): Promise<ChatRoom[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase.from('chat_rooms').select('*');
    return (data || []).map((r) => ({
      id: r.id,
      roomType: r.room_type,
      nameAr: r.name_ar,
      nameEn: r.name_en,
    }));
  },

  async getMessages(roomId: string): Promise<ChatMessage[]> {
    if (!isSupabaseConfigured || !supabase || !roomId) return [];
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(100);
    return (data || []).map((m) => ({
      id: m.id,
      roomId: m.room_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      messageType: m.message_type,
      body: m.body,
      mediaUrl: m.media_url || '',
      createdAt: m.created_at,
    }));
  },

  async sendMessage(payload: {
    roomId: string;
    senderId: string;
    senderName: string;
    messageType: 'text' | 'image' | 'file' | 'voice';
    body: string;
    mediaUrl?: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !payload.senderId) return;
    await supabase.from('messages').insert({
      room_id: payload.roomId,
      sender_id: payload.senderId,
      sender_name: payload.senderName,
      message_type: payload.messageType,
      body: payload.body,
      media_url: payload.mediaUrl || '',
    });
  },

  async uploadChatMedia(file: File): Promise<string | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const ext = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '') || 'bin';
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage.from('chat-media').upload(path, file, { upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from('chat-media').getPublicUrl(path);
    return data?.publicUrl || null;
  },

  async reportMessage(messageId: string, reporterId: string, reason: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !reporterId) return;
    await supabase.from('message_reports').insert({
      message_id: messageId,
      reporter_id: reporterId,
      reason: reason.trim() || 'Inappropriate content',
    });
  },

  async deleteMessage(messageId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('messages').delete().eq('id', messageId);
  },

  subscribeRoom(roomId: string, onNewMsg: (msg: ChatMessage) => void): () => void {
    if (!isSupabaseConfigured || !supabase || !roomId) return () => {};
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const r = payload.new as Record<string, unknown>;
          onNewMsg({
            id: String(r.id),
            roomId: String(r.room_id),
            senderId: String(r.sender_id),
            senderName: String(r.sender_name || ''),
            messageType: (r.message_type as ChatMessage['messageType']) || 'text',
            body: String(r.body || ''),
            mediaUrl: String(r.media_url || ''),
            createdAt: String(r.created_at),
          });
        }
      )
      .subscribe();
    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
