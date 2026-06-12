export interface ProcessedPDF {
    rawText: string;
    cleanText: string;
    chunks: string[];
    pageCount: number;
    title: string;
}
export declare function processPDF(buffer: Buffer): Promise<ProcessedPDF>;
//# sourceMappingURL=pdfService.d.ts.map