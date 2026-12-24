import type { ComponentRenderResult, TextRenderResult } from '../types';

export function isComponentRender(value: unknown): value is ComponentRenderResult {
    return Boolean(value && typeof value === 'object' && 'component' in value);
}

export function isTextRender(value: unknown): value is TextRenderResult {
    return Boolean(value && typeof value === 'object' && 'text' in value);
}
