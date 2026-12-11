import { maskValue } from './masking';
import type { MaskSettings } from './masking';
export function MaskedValue({ value, settings }: {
    value: string;
    settings?: MaskSettings;
}) {
    return <span className="masked-value">
        {maskValue(value, settings) || '—'}
    </span>;
}
