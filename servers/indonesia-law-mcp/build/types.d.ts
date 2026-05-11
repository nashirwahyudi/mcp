export interface IIndonesiaLawDocument {
    id: string;
    judul: string;
    nomor: string | null;
    tahun: string;
    instansi: string;
    jenis: string;
    status: string;
    detailUrl: string;
    downloadUrl: string;
}
export interface IIndonesiaLawDetail extends IIndonesiaLawDocument {
    originalSourceUrl: string | null;
    metadata: Record<string, string>;
    description?: string;
}
//# sourceMappingURL=types.d.ts.map