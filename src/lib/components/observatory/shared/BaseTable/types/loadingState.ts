export type LoadingState = 'idle' | 'loading' | 'error' | 'success';

export interface LoadingStateInfo {
    state: LoadingState;
    error?: Error | string;
    isLoading: boolean;
}
