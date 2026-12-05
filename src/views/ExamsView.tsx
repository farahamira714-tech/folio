import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../hooks/useStore';
import { pastExams, upcomingExams } from '../lib/exams';
import { todayKey } from '../lib/date';
import { icon } from '../lib/utils';
import { Empty, PageHeader } from '../components/ui';
import { SubjectTag } from '../components/Subject';
import { Countdown, ExamList, ExamModal, examWhen, type ExamDraft } from '../components/Exams';

export function ExamsView() {
  const { data } = useStore();
  const [draft, setDraft] = useState<ExamDraft | null>(null);
  const upcoming = upcomingExams(data.exams);
  const past = pastExams(data.exams);
  const next = upcoming[0];
  const add = () => setDraft({ date: todayKey() });

  return (
    <>
      <PageHeader
        index="07"
        label="Exams"
        vertical={`${upcoming.length} ahead — ${past.length} behind`}
        title={
          <>
            Mark the <em>dates</em>.
          </>
        }
        intro="Every exam gets a countdown on the dashboard and a marker in the planner. Once the day has passed, it moves to the archive on its own."
      >
        <button type="button" className="btn mt-8" onClick={add}>
          <Plus {...icon} size={14} /> Add an exam
        </button>
      </PageHeader>

      <section aria-labelledby="exams-next" className="grid grid-cols-12 gap-x-6 gap-y-12 border-t border-navy pb-20 pt-10 md:pb-28">
        <h2 id="exams-next" className="label col-span-12">
          Next up
        </h2>
        {!next ? (
          <div className="col-span-12 lg:col-span-8 lg:col-start-2">
            <Empty>No exams on the calendar. Enjoy the open road.</Empty>
          </div>
        ) : (
          <>
            <div className="col-span-12 lg:col-span-6 lg:col-start-2">
              <Countdown exam={next} size="xl" />
            </div>
            <div className="col-span-12 md:col-span-8 lg:col-span-4 lg:col-start-9 lg:self-end">
              <button type="button" onClick={() => setDraft(next)} className="block text-left">
                <span className="display text-[44px] italic md:text-[56px]">{next.title}</span>
              </button>
              <p className="num mt-3 text-[12px] uppercase tracking-[0.08em] text-navy/70">{examWhen(next)}</p>
              <SubjectTag id={next.subjectId} className="mt-2 flex" />
              {next.note && <p className="mt-4 max-w-sm font-serif text-[19px] italic leading-snug text-navy/70">“{next.note}”</p>}
            </div>
          </>
        )}
      </section>

      {upcoming.length > 1 && (
        <section aria-labelledby="exams-ahead" className="grid grid-cols-12 gap-x-6 border-t border-hair pb-20 pt-10">
          <h2 id="exams-ahead" className="display col-span-12 mb-8 text-[44px] md:col-span-3">
            Still <em>ahead</em>
          </h2>
          <div className="col-span-12 md:col-span-8 md:col-start-5">
            <ExamList exams={upcoming.slice(1)} onEdit={setDraft} />
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="exams-archive" className="grid grid-cols-12 gap-x-6 border-t border-hair pb-28 pt-10">
          <div className="col-span-12 mb-8 md:col-span-3">
            <h2 id="exams-archive" className="display text-[44px]">
              The <em>archive</em>
            </h2>
            <p className="mt-3 max-w-[24ch] text-[12px] text-navy/70">Past exams, kept for the record. Open one to edit or delete it.</p>
          </div>
          <div className="col-span-12 md:col-span-8 md:col-start-5">
            <ExamList exams={past} onEdit={setDraft} past />
          </div>
        </section>
      )}

      <ExamModal draft={draft} onClose={() => setDraft(null)} />
    </>
  );
}
