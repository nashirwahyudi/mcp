import { IIndonesiaLawDocument, IIndonesiaLawDetail } from './types.js';
export declare class JdihnScraper {
    private baseUrl;
    /**
     * Search laws by keyword
     */
    searchLaws(keyword: string): Promise<IIndonesiaLawDocument[]>;
    /**
     * Get detail of a law document
     */
    getLawDetail(id: string): Promise<IIndonesiaLawDetail>;
}
//# sourceMappingURL=scraper.d.ts.map