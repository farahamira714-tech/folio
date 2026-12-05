import { useStore } from '../../hooks/useStore';
import { SITE_HOST } from '../../config';
import { ShareFolioButton } from '../ShareFolio';

/** Settings › Sharing: the credit line on shared images, and the invitation */
export function SharingSection() {
  const { data, updateSettings } = useStore();
  return (
    <div className="space-y-6">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={data.settings.shareCredit}
          onChange={(e) => updateSettings({ shareCredit: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 accent-navy"
        />
        <span>
          <span className="block text-[13px]">Credit Folio on images I share</span>
          <span className="mt-1 block text-[12px] leading-relaxed text-navy/70">
            Adds a small line, <span className="label text-[10px] text-navy">Made with Folio · {SITE_HOST}</span>, in the corner of the
            Year Issue card.
          </span>
        </span>
      </label>
      <div className="border-t border-hair pt-4">
        <ShareFolioButton />
        <p className="mt-1 text-[12px] leading-relaxed text-navy/70">Sends the link with one line: a calm, editorial study planner, free, no account needed.</p>
      </div>
    </div>
  );
}
