import express from 'express'
import { z } from 'zod'
import { isZephyrEnabled, ZephyrClient, ZephyrError } from '../zephyr/zephyrClient'

export const zephyrRouter = express.Router()

const TestCaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(255),
  summary: z.string().trim().min(1),
  steps: z.array(z.string()).max(100),
  testData: z.string().optional(),
  expectedResult: z.string()
})

const CreateTestCasesSchema = z.object({
  projectKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]+$/).transform(value => value.toUpperCase()),
  cases: z.array(TestCaseSchema).min(1)
})

type CaseCreationResult = {
  testCaseId: string
  title: string
  status: 'created' | 'created-with-step-error' | 'failed'
  zephyrKey?: string
  error?: string
}

function parseBody(body: unknown, res: express.Response) {
  const result = CreateTestCasesSchema.safeParse(body)
  if (!result.success) {
    res.status(400).json({ error: result.error.issues.map(issue => issue.message).join(', ') })
    return undefined
  }
  return result.data
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Unexpected error creating test case in Zephyr'
}

zephyrRouter.post('/testcases', async (req, res) => {
  const body = parseBody(req.body, res)
  if (!body) return

  if (!isZephyrEnabled()) {
    res.status(503).json({ error: 'ZEPHYR_API_KEY is not configured on the server' })
    return
  }

  const client = new ZephyrClient()
  try {
    await client.locateProject(body.projectKey)
  } catch (err) {
    const status = err instanceof ZephyrError && err.status >= 400 && err.status < 600 ? err.status : 502
    res.status(status).json({ error: errorMessage(err) })
    return
  }

  const results: CaseCreationResult[] = []

  for (const testCase of body.cases) {
    let zephyrKey: string
    try {
      const created = await client.createTestCase({
        projectKey: body.projectKey,
        name: testCase.title,
        objective: testCase.summary
      })
      zephyrKey = created.key
    } catch (err) {
      results.push({
        testCaseId: testCase.id,
        title: testCase.title,
        status: 'failed',
        error: errorMessage(err)
      })
      continue
    }

    try {
      if (testCase.steps.length > 0) {
        await client.createTestSteps(
          zephyrKey,
          testCase.steps.map((description, index) => ({
            description,
            testData: testCase.testData || '',
            expectedResult: index === testCase.steps.length - 1
              ? testCase.expectedResult
              : 'Step completed successfully'
          }))
        )
      }
      results.push({
        testCaseId: testCase.id,
        title: testCase.title,
        status: 'created',
        zephyrKey
      })
    } catch (err) {
      results.push({
        testCaseId: testCase.id,
        title: testCase.title,
        status: 'created-with-step-error',
        zephyrKey,
        error: errorMessage(err)
      })
    }
  }

  res.json({
    results,
    successfulCount: results.filter(result => result.status === 'created').length,
    failedCount: results.filter(result => result.status !== 'created').length
  })
})

zephyrRouter.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ZephyrError) {
    res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({ error: err.message })
    return
  }
  console.error('Zephyr route error:', err)
  res.status(500).json({ error: 'Unexpected error creating test cases in Zephyr' })
})
