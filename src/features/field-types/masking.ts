export interface MaskSettings {
    showFirst: number;
    showLast: number;
}
/** Presentation only. Never use frontend masking as an access-control boundary. */
export function maskValue(value: string, settings?: MaskSettings): string {
    if (!value)
        return '';
    const chars = Array.from(value);
    const count = chars.filter(function isData(char) { 
        return /[\p{L}\p{N}]/u.test(char); }).length;
    const first = settings?.showFirst;
    const last = settings?.showLast;
    if (first === undefined || last === undefined || !Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 0 || last < 0 || first + last >= count) {
        return chars.map(function hide(char) { 
            return /[- .()/]/.test(char) ? char : '*'; }).join('');
    }
    let position = 0;
    return chars.map(function mask(char) {
        if (!/[\p{L}\p{N}]/u.test(char))
            return /[- .()/]/.test(char) ? char : '*';
        const index = position++;
        return index < first || index >= count - last ? char : '*';
    }).join('');
}
// The document demonstrates 9 = digit. Other pattern grammars are not specified.
export function formatNumericValue(value: string, pattern: string): string {
    if (!/^9[9\- .()/]*$/.test(pattern))
        return value;
    const digits = value.replace(/[^0-9]/g, '');
    let index = 0;
    let result = '';
    for (const char of pattern) {
        if (index >= digits.length)
            break;
        result += char === '9' ? digits[index++] : char;
    }
    return result;
}
