export declare const TEST_CATEGORIES: {
    readonly Functional: "Valid, happy-path behaviour that verifies each acceptance criterion works as specified";
    readonly Negative: "Invalid input, wrong actions or error conditions; the system must reject them gracefully with clear errors";
    readonly Boundary: "Values at, just below and just above limits (min/max lengths, ranges, counts, dates, time-outs)";
    readonly 'Edge Case': "Unusual but possible situations: empty/duplicate data, concurrency, interrupted flows, retries, unusual sequences";
    readonly UI: "Visual layout, labels, messages, field states, navigation and responsiveness of the user interface";
    readonly Accessibility: "Keyboard navigation, focus order, screen-reader labels/ARIA, colour contrast, WCAG 2.1 AA compliance";
    readonly Security: "Authentication, authorisation/role checks, input injection (SQL/XSS), session handling, sensitive data exposure";
    readonly Usability: "Ease of use, clarity of messages and instructions, number of steps, user guidance and feedback";
};
export type TestCategory = keyof typeof TEST_CATEGORIES;
export declare const ALL_CATEGORIES: TestCategory[];
//# sourceMappingURL=categories.d.ts.map