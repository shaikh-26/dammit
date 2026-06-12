export interface QuizQuestion {
    type: 'mcq' | 'truefalse' | 'short';
    question: string;
    options?: string[];
    answer: string | number | boolean;
    explanation: string;
}
export declare function generateQuiz(documentContent: string, documentTitle: string, questionCount?: number): Promise<QuizQuestion[]>;
//# sourceMappingURL=quizService.d.ts.map