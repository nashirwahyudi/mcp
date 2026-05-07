export interface ILawDocument {
    id: string;
    title: string;
    type: string;
    issuingAuthority: string;
    issuingDate: string;
    effectiveDate: string;
    status: string;
    url: string;
    pdfUrl?: string;
}
export interface ILawDetail extends ILawDocument {
    content?: string;
    originalFiles: string[];
}
//# sourceMappingURL=types.d.ts.map