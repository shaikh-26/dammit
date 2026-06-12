export interface DocumentSummary {
    title: string;
    brief: string;
    keyPoints: string[];
    importantConcepts: string[];
    examTips: string[];
    estimatedReadTime: string;
}
export declare function generateSummary(documentContent: string, documentTitle: string): Promise<DocumentSummary>;
//# sourceMappingURL=summaryService.d.ts.map