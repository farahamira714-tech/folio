import { useStore } from '../../hooks/useStore';
import type { ColorStyle, ThemeChoice } from '../../lib/types';
import { colorVars, type ColorName } from '../../lib/palette';
import { Checkbox, Segmented } from '../ui';

const SAMPLES: { title: string; time: string; color: ColorName }[] = [
  { title: 'Read chapter four', time: '09:00', color: 'dusty' },
  { title: 'Problem set', time: '11:30', color: 'terracotta' },
  { title: 'Evening walk', time: '18:00', color: 'sage' },
];

/** Colour display style with a live preview (the preview sets its own style attribute) */
export function AppearanceSection() {
  const { data, updateSettings } = useStore();
  const style = data.settings.colorStyle;
  return (
    <div>
      <p className="label mb-2">Edition</p>
      <Segmented<ThemeChoice>
        label="Edition"
        value={data.settings.theme}
        onChange={(v) => updateSettings({ theme: v })}
        options={[
          { value: 'system', label: 'Match system' },
          { value: 'day', label: 'Day' },
          { value: 'night', label: 'Night' },
        ]}
        className="-ml-2"
      />
      <p className="mb-8 mt-2 text-[12px] text-navy/70">“Match system” follows your device’s light or dark setting.</p>

      <p className="label mb-2">Colour style</p>
      <Segmented<ColorStyle>
        label="Colour style"
        value={style}
        onChange={(v) => updateSettings({ colorStyle: v })}
        options={[
          { value: 'tinted', label: 'Tinted' },
          { value: 'outline', label: 'Outline' },
          { value: 'bold', label: 'Bold' },
        ]}
        className="-ml-2"
      />
      <p className="mt-2 text-[12px] text-navy/70">
        How coloured tasks, events and blocks appear. New items start without a colour; right-click (or long-press) any of them to pick one.
      </p>

      <div aria-label="Preview" role="group" className="mt-5 space-y-px border-t border-hair pt-4">
        {SAMPLES.map((s, i) => (
          <div
            key={s.title}
            style={colorVars(s.color)}
            className="colored flex items-center gap-3 border border-hair px-3 py-2.5"
          >
            <Checkbox size="sm" checked={i === 2} onChange={() => {}} label={`Preview: ${s.title}`} />
            <span className="num text-[11px] text-navy/70">{s.time}</span>
            <span className="text-[14px]">{s.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
