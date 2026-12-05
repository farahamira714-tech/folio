import { useStore } from '../hooks/useStore';
import { toKey, todayKey } from '../lib/date';
import { PageHeader, PriorityMark, Stat, VerticalText } from '../components/ui';
import { TaskList, filterTasks } from '../components/TaskList';

export function TasksView() {
  const { data } = useStore();
  const today = todayKey();
  const open = data.tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due && t.due < today).length;
  const high = open.filter((t) => t.priority === 'high').length;
  const doneToday = data.tasks.filter((t) => t.done && t.doneAt && toKey(new Date(t.doneAt)) === today).length;

  return (
    <>
      <PageHeader
        index="03"
        label="Tasks"
        vertical="The list — in order of weight"
        title={
          <>
            Things to <em>do</em>.
          </>
        }
        intro="Write it down, weigh it, cross it out. Tasks with a date appear in the planner on that day."
      />
      <div className="relative grid grid-cols-12 gap-x-6 gap-y-16 border-t border-navy pb-28 pt-12">
        <div aria-hidden className="absolute bottom-12 left-0 top-12 hidden w-10 justify-center border-r border-hair md:flex">
          <VerticalText className="label sticky top-24 self-start">{filterTasks(data.tasks, 'today', today).length} open today</VerticalText>
        </div>
        <div className="col-span-12 md:col-span-11 md:col-start-2 lg:col-span-7 lg:col-start-2 lg:pl-6">
          <TaskList size="lg" />
        </div>
        <aside className="col-span-12 md:col-span-10 md:col-start-2 lg:col-span-3 lg:col-start-10 lg:mt-28">
          <div className="space-y-10">
            <Stat value={String(open.length).padStart(2, '0')} label="Open" sub={`${high} of them weighted high`} />
            <Stat value={String(overdue).padStart(2, '0')} label="Running late" />
            <Stat value={String(doneToday).padStart(2, '0')} label="Crossed out today" />
          </div>
          <div className="mt-14 border-t border-navy pt-5">
            <p className="label mb-4">Key</p>
            <ul className="space-y-2 text-[13px] text-navy/70">
              <li className="flex items-center gap-2">
                <PriorityMark priority="high" /> High — do it first
              </li>
              <li className="flex items-center gap-2">
                <PriorityMark priority="normal" /> Normal
              </li>
              <li className="flex items-center gap-2">
                <PriorityMark priority="low" /> Low — when there’s time
              </li>
            </ul>
            <p className="mt-4 text-[12px] leading-relaxed text-navy/70">Click a mark to change it. Click a title to edit it.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
