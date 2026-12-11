export interface FieldType {
    id: number;
    key: string;
    name: string;
    placeholder: string;
    format: string;
    maskedAs: string;
    keyboardItemId: number;
    keyboard: string;
    htmlInputMode: string;
    checkModeItemId: number;
    check: string;
    checkCode: string;
    allowedCharsItemId: number;
    allowedCharacters: string;
    allowedCharsRegex: string;
    showFirst: number;
    showLast: number;
    isPersonIdentity: boolean;
    logUnmasking: boolean;
    totalCount: number;
    // Not present in the supplied response. Do not infer from ShowDeactivated.
    isActive?: boolean;
}
export interface FieldTypeDraft {
    id: number;
    key: string;
    name: string;
    placeholder: string;
    pattern: string;
    keyboardItemId: number;
    checkModeItemId: number;
    allowedCharsItemId: number;
    showFirst: number;
    showLast: number;
    isPersonIdentity: boolean;
    logUnmasking: boolean;
}
