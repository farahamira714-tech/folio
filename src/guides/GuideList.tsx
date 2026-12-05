import { ArrowUpRight } from 'lucide-react';
import { icon } from '../lib/utils';
import { GUIDES, guideNumber, guidePath, type Guide } from './catalog';

/** The guides as an editorial contents list: number, title, standfirst, reading time */
export function GuideList({ guides = GUIDES, headingLevel = 3 }: { guides?: Guide[]; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <ol className="border-t border-navy">
      {guides.map((g) => (
        <li key={g.slug} className="border-b border-hair">
          <a
            href={guidePath(g)}
            className="group grid grid-cols-12 gap-x-6 gap-y-2 py-6 transition-colors duration-200 hover:bg-paper/70 md:py-8"
          >
            <span className="display col-span-2 text-[44px] leading-none text-navy/70 transition-colors group-hover:text-terra md:col-span-1 md:text-[56px]">
              {guideNumber(g)}
            </span>
            <span className="col-span-10 md:col-span-6">
              <span className="label flex flex-wrap items-center gap-x-3">
                <span>{g.kicker}</span>
                <span aria-hidden>·</span>
                <span className="num tracking-[0.12em]">{g.minutes} min read</span>
              </span>
              <H className="display mt-3 text-[28px] leading-[1.02] md:text-[36px]">
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">
                  {g.title}
                </span>
              </H>
            </span>
            <span className="col-span-12 flex items-start justify-between gap-4 md:col-span-5 md:pt-7">
              <span className="max-w-[46ch] text-[14px] leading-relaxed text-navy/70">{g.description}</span>
              <ArrowUpRight
                {...icon}
                size={18}
                aria-hidden
                className="mt-1 shrink-0 text-navy/70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-terra"
              />
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}
