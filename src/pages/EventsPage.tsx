import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Image as ImageIcon, MapPin, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { EventItem, EventPhoto, eventsService } from '../services/eventsService';

export const EventsPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [photos, setPhotos] = useState<EventPhoto[]>([]);

  const loadAll = async () => {
    const [ev, ph] = await Promise.all([
      eventsService.getEvents(authProfile?.id),
      eventsService.getPhotos(),
    ]);
    setEvents(ev);
    setPhotos(ph);
  };

  useEffect(() => {
    void loadAll();
  }, [authProfile?.id]);

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-6">
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 space-y-4">
        <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
          <Calendar className="w-6 h-6" />
          <span>{lang === 'ar' ? 'الفعاليات القادمة' : 'Upcoming Events'}</span>
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const remaining = Math.max(0, ev.capacity - ev.registeredCount);
            const isFull = remaining === 0 && !ev.isRegistered;
            return (
              <div key={ev.id} className="skeuo-inset rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black">
                    {new Date(ev.eventDate).toLocaleDateString()}
                  </span>
                  <span className="font-bold flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {remaining} {lang === 'ar' ? 'مكان متبقي' : 'spots left'}
                  </span>
                </div>
                <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                  {lang === 'ar' ? ev.titleAr : ev.titleEn}
                </h2>
                <p className="opacity-85 leading-relaxed">
                  {lang === 'ar' ? ev.descriptionAr : ev.descriptionEn}
                </p>
                {ev.location && (
                  <div className="flex items-center gap-1 font-bold opacity-80">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{ev.location}</span>
                  </div>
                )}
                {authProfile && (
                  <button
                    type="button"
                    disabled={isFull}
                    onClick={async () => {
                      await eventsService.toggleRsvp(ev.id, authProfile.id, ev.isRegistered);
                      await loadAll();
                    }}
                    className={`skeuo-btn w-full py-2 text-xs ${
                      ev.isRegistered ? 'skeuo-btn-gold' : 'skeuo-btn-maroon'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {ev.isRegistered
                        ? lang === 'ar'
                          ? 'تم التسجيل (إلغاء)'
                          : 'Registered (Cancel)'
                        : isFull
                          ? lang === 'ar'
                            ? 'مكتمل العدد'
                            : 'Full'
                          : lang === 'ar'
                            ? 'تأكيد الحضور (RSVP)'
                            : 'RSVP Now'}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {photos.length > 0 && (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 space-y-4">
          <h2 className="text-lg font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            <span>{lang === 'ar' ? 'ألبوم صور العيلة' : 'Family Photo Album'}</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((p) => (
              <div key={p.id} className="skeuo-inset rounded-2xl overflow-hidden">
                <img src={p.photoUrl} alt={p.caption} className="w-full h-36 object-cover" />
                {p.caption && <p className="p-2 text-[11px] font-bold truncate">{p.caption}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
