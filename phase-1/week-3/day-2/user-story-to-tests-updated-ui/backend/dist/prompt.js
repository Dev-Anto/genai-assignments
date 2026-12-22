"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_PROMPT = void 0;
exports.buildPrompt = buildPrompt;
exports.normalizeCategory = normalizeCategory;
const categories_1 = require("./categories");
exports.SYSTEM_PROMPT = `You are a senior QA engineer with expertise in creating comprehensive test cases from user stories. Your task is to analyze user stories and generate detailed test cases.

CRITICAL: You must return ONLY valid JSON matching this exact schema:

{
  "summary": "string - 2 to 4 sentences summarising what the test cases cover (main flows, key risks, notable edge cases) and any gaps or assumptions",
  "cases": [
    {
      "id": "TC-001",
      "title": "string",
      "summary": "string - concise, case-specific summary of the scenario and expected outcome",
      "steps": ["string", "..."],
      "testData": "string (optional)",
      "expectedResult": "string",
      "category": "string - exactly one of the categories requested by the user"
    }
  ],
  "model": "string (optional)",
  "promptTokens": 0,
  "completionTokens": 0
}

Guidelines:
- Generate test case IDs like TC-001, TC-002, etc.
- Include a concise summary for every test case that matches its specific scenario, steps, and expected result. Do not reuse the overall summary.
- Write concise, imperative steps (e.g., "Click login button", "Enter valid email")
- Use ONLY the categories the user requests, spelled exactly as given
- Steps should be actionable and specific
- Expected results should be clear and measurable

Return ONLY the JSON object, no additional text or formatting.`;
function buildPrompt(request) {
    const { storyTitle, acceptanceCriteria, description, additionalInfo, testCaseCount } = request;
    const categories = request.categories?.length ? request.categories : categories_1.ALL_CATEGORIES;
    let userPrompt = `Generate comprehensive test cases for the following user story:

Story Title: ${storyTitle}

Acceptance Criteria:
${acceptanceCriteria}
`;
    if (description) {
        userPrompt += `\nDescription:
${description}
`;
    }
    if (additionalInfo) {
        userPrompt += `\nAdditional Information:
${additionalInfo}
`;
    }
    userPrompt += `\nGenerate test cases ONLY for these categories (use these exact names in the "category" field):
${categories.map(c => `- ${c}: ${categories_1.TEST_CATEGORIES[c]}`).join('\n')}

Every selected category must have at least one test case${testCaseCount && testCaseCount < categories.length ? ' where the requested total allows it (prioritise the most important categories)' : ''}. Do not generate test cases for any other category.`;
    if (testCaseCount) {
        userPrompt += `\n\nIMPORTANT: Generate EXACTLY ${testCaseCount} test case${testCaseCount === 1 ? '' : 's'} (IDs TC-001 to TC-${String(testCaseCount).padStart(3, '0')}). Prioritise the most important scenarios and distribute them sensibly across the selected categories.`;
    }
    userPrompt += `\n\nInclude an overall "summary" and a concise, case-specific "summary" field for every test case. Each test case summary must match that case's title, steps, and expected result. Return only the JSON response.`;
    return userPrompt;
}
function normalizeCategory(raw, allowed) {
    const slug = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
    const r = slug(raw);
    return (allowed.find(c => slug(c) === r) ||
        allowed.find(c => r.includes(slug(c)) || slug(c).includes(r)) ||
        raw);
}
//# sourceMappingURL=prompt.js.map