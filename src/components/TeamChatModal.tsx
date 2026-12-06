import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Shield, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';
import { TeamChatMessage } from '../types/models';

export const TeamChatModal: React.FC = () => {
  const { user, teamChatModalOpen, setTeamChatModalOpen, lang, t } = useApp();
  const teams = dataService.getTeams();
  const [selectedTeamId, setSelectedTeamId] = useState(user?.teamId || teams[0]?.id || '');
  const [messages, setMessages] = useState<TeamChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.teamId) {
      setSelectedTeamId(user.teamId);
    } else if (!selectedTeamId && teams[0]?.id) {
      setSelectedTeamId(teams[0].id);
    }
  }, [user?.teamId, teams, selectedTeamId]);

  useEffect(() => {
    if (!teamChatModalOpen) return;
    setMessages(dataService.getTeamMessages(selectedTeamId));
    const unsub = dataService.subscribeToTeamChat(selectedTeamId, (newMsg) => {
      setMessages((prev) =>
        prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
      );
    });
    return unsub;
  }, [teamChatModalOpen, selectedTeamId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  if (!teamChatModalOpen || !user) return null;

  const activeTeam = teams.find((tm) => tm.id === selectedTeamId) || teams[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const updated = dataService.sendTeamMessage(user, selectedTeamId, draft);
    setMessages(updated);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-lg h-[85dvh] rounded-3xl p-4 sm:p-5 flex flex-col relative">
        {/* Team Chat Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#C9B596]/70 dark:border-[#4C332D]">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-full skeuo-brass p-0.5 overflow-hidden shrink-0">
              <img
                src={activeTeam?.logoUrl || '/logo.png'}
                alt={activeTeam?.nameEn || 'Team'}
                className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.teamChatBtn}</span>
              </h2>
              {teams.length === 0 ? (
                <span className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE]">
                  {lang === 'ar' ? 'لا توجد فرق بعد' : 'No teams yet'}
                </span>
              ) : (
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="text-xs font-bold bg-transparent outline-none text-[#7C6055] dark:text-[#D7C3AE] max-w-full"
                >
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id} className="dark:bg-[#24161b]">
                      {lang === 'ar' ? tm.nameAr : tm.nameEn}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTeamChatModalOpen(false)}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 shrink-0"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages Stream */}
        <div ref={listRef} className="flex-1 overflow-y-auto py-4 space-y-3 pe-1">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-[#7C6055] py-8">
              {lang === 'ar'
                ? 'لا توجد رسائل في غرفة الفريق بعد. ابدأ التحية!'
                : 'No messages in this team room yet. Say hello!'}
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.userId === user.id;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                      isMe ? 'skeuo-maroon-panel text-[#FFF7E6]' : 'skeuo-inset'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-black text-[10px] opacity-85">
                      <span>{m.userName}</span>
                      {m.role !== 'player' && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-400/25 text-[#FAE084] inline-flex items-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" />
                          {m.role}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed">{m.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="pt-3 border-t border-[#C9B596]/70 dark:border-[#4C332D] flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={lang === 'ar' ? 'اكتب رسالة لفريقك...' : 'Message your team...'}
            className="flex-1 skeuo-inset rounded-xl px-3.5 py-2.5 text-sm outline-none"
          />
          <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 py-2.5 text-xs">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
