export interface FilterConfig {
    search?: string;
    category?: string;
    subcategory?: string;
    tags?: string[];
    startDate?: string;
    endDate?: string;
}

export interface FilterOptions {
    categories?: Array<{ id: string; name: string }>;
    tags?: string[];
    dateRange?: {
        min: string;
        max: string;
    };
}
