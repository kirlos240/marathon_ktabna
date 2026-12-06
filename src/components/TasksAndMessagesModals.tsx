import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Coins,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';

export const TasksModal: React.FC = () => {
  const { user, setUser, tasksModalOpen, setTasksModalOpen, lang, t } = useApp();

  if (!tasksModalOpen || !user) return null;

  const tasks = dataService.getTasks();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-xl max-h-[88dvh] rounded-3xl p-4 sm:p-6 flex flex-col relative">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl skeuo-maroon-panel flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5 text-[#FAE084]" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#5C162E] dark:text-[#FAE084] truncate">
              {t.tasksModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setTasksModalOpen(false)}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 shrink-0"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-3 pe-1">
          {tasks.map((task) => {
            const prog = dataService.getTaskProgress(user, task);
            const isClaimed = user.claimedTasks.includes(task.id);

            return (
              <div key={task.id} className="skeuo-inset rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-[#3E2723] dark:text-[#F5EBD9]">
                      {lang === 'ar' ? task.titleAr : task.titleEn}
                    </h3>
                    <p className="text-xs text-[#7C6055] dark:text-[#D7C3AE] mt-0.5">
                      {lang === 'ar' ? task.descAr : task.descEn}
                    </p>
                  </div>
                  <span className="skeuo-brass px-2.5 py-1 rounded-full text-[11px] font-black shrink-0">
                    +{task.rewardPoints} {t.points} / +{task.rewardTalents} {t.talents}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="h-2.5 rounded-full bg-black/15 dark:bg-black/50 overflow-hidden">
                      <div
                        className="h-full skeuo-brass"
                        style={{
                          width: `${Math.round((prog.current / task.targetCount) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[#7C6055] mt-1 block">
                      {prog.current} / {task.targetCount}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isClaimed || !prog.completed}
                    onClick={() => setUser(dataService.claimTask(user, task))}
                    className={`skeuo-btn px-3.5 py-1.5 text-xs ${
                      isClaimed
                        ? 'skeuo-btn-parchment'
                        : prog.completed
                          ? 'skeuo-btn-gold'
                          : 'skeuo-btn-parchment'
                    }`}
                  >
                    {isClaimed ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t.claimed}</span>
                      </>
                    ) : prog.completed ? (
                      <>
                        <Coins className="w-3.5 h-3.5" />
                        <span>{t.claimTask}</span>
                      </>
                    ) : (
                      <span>{t.inProgress}</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MessageAdminModal: React.FC = () => {
  const { user, messageModalOpen, setMessageModalOpen, messages, refreshMessages, lang, t } =
    useApp();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sentOk, setSentOk] = useState(false);

  if (!messageModalOpen || !user) return null;

  const myMessages = messages.filter((m) => m.userId === user.id);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    dataService.sendMessageToAdmin(user, subject, body);
    refreshMessages();
    setSubject('');
    setBody('');
    setSentOk(true);
    setTimeout(() => setSentOk(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-lg max-h-[90dvh] rounded-3xl p-4 sm:p-6 flex flex-col relative">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl skeuo-maroon-panel flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 text-[#FAE084]" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#5C162E] dark:text-[#FAE084] truncate">
              {t.msgModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setMessageModalOpen(false)}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 shrink-0"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSend} className="space-y-3 mb-5">
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t.msgSubject}
            className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm outline-none"
          />
          <textarea
            rows={3}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t.msgBody}
            className="w-full skeuo-inset rounded-xl px-3.5 py-2.5 text-sm outline-none resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            {sentOk ? (
              <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                {lang === 'ar' ? 'تم إرسال رسالتك للإدارة!' : 'Message sent to Admin!'}
              </span>
            ) : (
              <span />
            )}
            <button type="submit" className="skeuo-btn skeuo-btn-maroon px-5 py-2.5 text-xs">
              <Send className="w-3.5 h-3.5 text-[#FAE084]" />
              <span>{t.sendMsgBtn}</span>
            </button>
          </div>
        </form>

        {myMessages.length > 0 && (
          <div className="border-t border-[#C9B596]/70 dark:border-[#4C332D] pt-3 overflow-y-auto space-y-2.5">
            <h3 className="text-xs font-black text-[#7C6055] uppercase">{t.myMessages}</h3>
            {myMessages.map((m) => (
              <div key={m.id} className="skeuo-inset rounded-2xl p-3 text-xs space-y-1">
                <div className="font-black text-[#5C162E] dark:text-[#FAE084]">{m.subject}</div>
                <p className="text-[#3E2723] dark:text-[#E8DCC8]">{m.body}</p>
                {m.reply && (
                  <div className="mt-1.5 pt-1.5 border-t border-[#C9B596]/40 text-emerald-700 dark:text-emerald-300 font-bold flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{m.reply}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
