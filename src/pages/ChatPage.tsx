import React, { useEffect, useRef, useState } from 'react';
import { Flag, Image as ImageIcon, MessageCircle, Send, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ChatMessage, ChatRoom, chatService } from '../services/chatService';

const QUICK_EMOJIS = ['🙏', '❤️', '✨', '📖', '🕊️', '🔥'];

export const ChatPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const isAdmin = authProfile?.role === 'admin' || authProfile?.role === 'super_admin';

  useEffect(() => {
    void chatService.getRooms().then((rList) => {
      setRooms(rList);
      if (rList[0]?.id) setActiveRoomId(rList[0].id);
    });
  }, []);

  useEffect(() => {
    if (!activeRoomId) return;
    void chatService.getMessages(activeRoomId).then(setMessages);
    const unsub = chatService.subscribeRoom(activeRoomId, (newMsg) => {
      setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));
    });
    return unsub;
  }, [activeRoomId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !authProfile) return;
    await chatService.sendMessage({
      roomId: activeRoomId,
      senderId: authProfile.id,
      senderName: authProfile.fullName,
      messageType: 'text',
      body: draft.trim(),
    });
    setDraft('');
  };

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28">
      <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-6 flex flex-col h-[78dvh] space-y-4">
        {/* Room Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C9B596]/60 dark:border-[#4C332D]">
          <h1 className="text-lg sm:text-xl font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <span>{lang === 'ar' ? 'دردشة عيلة درس الكتاب' : 'Community Chat'}</span>
          </h1>

          <div className="flex flex-wrap gap-1.5">
            {rooms.map((rm) => (
              <button
                key={rm.id}
                type="button"
                onClick={() => setActiveRoomId(rm.id)}
                className={`skeuo-btn px-3 py-1.5 text-[11px] ${
                  activeRoomId === rm.id ? 'skeuo-btn-maroon text-white' : 'skeuo-btn-parchment'
                }`}
              >
                {lang === 'ar' ? rm.nameAr : rm.nameEn}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Stream */}
        <div ref={listRef} className="flex-1 overflow-y-auto space-y-3 pe-1">
          {messages.map((m) => {
            const isMe = m.senderId === authProfile?.id;
            return (
              <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 ${
                    isMe ? 'skeuo-maroon-panel text-[#FFF7E6]' : 'skeuo-inset'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px] font-black opacity-80">
                    <span>{m.senderName}</span>
                    <div className="flex items-center gap-1.5">
                      {authProfile && !isMe && (
                        <button
                          type="button"
                          onClick={() =>
                            void chatService.reportMessage(m.id, authProfile.id, 'Reported by member')
                          }
                          title={lang === 'ar' ? 'إبلاغ' : 'Report'}
                        >
                          <Flag className="w-3 h-3" />
                        </button>
                      )}
                      {(isAdmin || isMe) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await chatService.deleteMessage(m.id);
                            setMessages((prev) => prev.filter((x) => x.id !== m.id));
                          }}
                          title={lang === 'ar' ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3 h-3 text-rose-400" />
                        </button>
                      )}
                    </div>
                  </div>

                  {m.messageType === 'image' && m.mediaUrl && (
                    <img
                      src={m.mediaUrl}
                      alt="attachment"
                      className="max-h-56 rounded-xl object-cover"
                    />
                  )}
                  {m.messageType === 'file' && m.mediaUrl && (
                    <a
                      href={m.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-bold"
                    >
                      📎 {m.body || 'Attachment'}
                    </a>
                  )}
                  {m.body && m.messageType !== 'file' && (
                    <p className="text-xs sm:text-sm leading-relaxed">{m.body}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Composer */}
        {authProfile ? (
          <div className="space-y-2 pt-2 border-t border-[#C9B596]/60 dark:border-[#4C332D]">
            <div className="flex items-center gap-1.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => d + em)}
                  className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/10 text-sm cursor-pointer"
                >
                  {em}
                </button>
              ))}
              <label className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-[11px] cursor-pointer ms-auto">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'صورة / ملف' : 'Media'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || !authProfile) return;
                    const url = await chatService.uploadChatMedia(file);
                    if (!url) return;
                    const isImg = file.type.startsWith('image/');
                    await chatService.sendMessage({
                      roomId: activeRoomId,
                      senderId: authProfile.id,
                      senderName: authProfile.fullName,
                      messageType: isImg ? 'image' : 'file',
                      body: file.name,
                      mediaUrl: url,
                    });
                  }}
                />
              </label>
            </div>

            <form onSubmit={handleSendText} className="flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب رسالتك...' : 'Type your message...'}
                className="flex-1 skeuo-inset rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 py-2.5 text-xs">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="text-center text-xs font-bold text-[#7C6055] py-2">
            {lang === 'ar' ? 'سجّل الدخول للمشاركة في الدردشة.' : 'Sign in to join the chat.'}
          </div>
        )}
      </div>
    </main>
  );
};
