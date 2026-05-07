import { ILawDocument, ILawDetail } from './types.js';
export declare class VietnamLawScraper {
    private baseUrl;
    /**
     * List laws by year
     * @param year The year to search for
     */
    listLawsByYear(year: string): Promise<ILawDocument[]>;
    /**
     * Get detail of a law document
     * @param itemId The ItemID from vbpl.vn
     */
    getLawDetail(itemId: string): Promise<ILawDetail>;
    private extractType;
    private extractDate;
    private getMockLaws;
}
//# sourceMappingURL=scraper.d.ts.map