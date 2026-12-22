export interface ZephyrTestCaseInput {
  projectKey: string
  name: string
  objective: string
}

export interface ZephyrInlineStep {
  description: string
  testData: string
  expectedResult: string
}

interface ZephyrTestCaseResponse {
  key: string
}

const REGIONAL_BASE_URLS = [
  'https://api.zephyrscale.smartbear.com/v2',
  'https://eu.api.zephyrscale.smartbear.com/v2',
  'https://au.api.zephyrscale.smartbear.com/v2',
  'https://de.api.zephyrscale.smartbear.com/v2'
]

export class ZephyrError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export function isZephyrEnabled(): boolean {
  return !!process.env.ZEPHYR_API_KEY?.trim()
}

function getErrorMessage(body: unknown, fallback: string): string {
  if (typeof body === 'string' && body) return body.slice(0, 300)
  if (typeof body !== 'object' || body === null) return fallback

  const record = body as Record<string, unknown>
  const messages = Array.isArray(record.errorMessages)
    ? record.errorMessages.map(String)
    : []
  const errors = typeof record.errors === 'object' && record.errors !== null
    ? Object.values(record.errors as Record<string, unknown>).map(String)
    : []
  const detail = [...messages, ...errors].join('; ')
  return detail || (typeof record.message === 'string' ? record.message : fallback)
}

export class ZephyrClient {
  private readonly configuredBaseUrl: string | undefined
  private baseUrl: string | undefined
  private readonly token: string

  constructor() {
    const token = process.env.ZEPHYR_API_KEY?.trim()
    if (!token) throw new ZephyrError('ZEPHYR_API_KEY is not configured on the server', 503)

    this.token = token
    const configuredBaseUrl = process.env.ZEPHYR_API_BASE_URL?.replace(/\/+$/, '')
    if (configuredBaseUrl && !REGIONAL_BASE_URLS.includes(configuredBaseUrl)) {
      throw new ZephyrError('ZEPHYR_API_BASE_URL must be a supported Zephyr Cloud regional URL', 500)
    }
    this.configuredBaseUrl = configuredBaseUrl
    this.baseUrl = configuredBaseUrl
  }

  private async send(url: string, body?: unknown) {
    let response: Response
    try {
      response = await fetch(url, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(20_000)
      })
    } catch (err) {
      throw new ZephyrError(`Could not reach Zephyr: ${(err as Error).message}`, 502)
    }

    const text = await response.text()
    let data: unknown
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }
    return { response, data }
  }

  async locateProject(projectKey: string): Promise<void> {
    const candidates = this.configuredBaseUrl ? [this.configuredBaseUrl] : REGIONAL_BASE_URLS
    let sawUnauthorized = false
    let sawNotFound = false

    for (const baseUrl of candidates) {
      const { response, data } = await this.send(
        `${baseUrl}/testcases?projectKey=${encodeURIComponent(projectKey)}&maxResults=1`
      )
      if (response.ok) {
        this.baseUrl = baseUrl
        return
      }

      if (this.configuredBaseUrl) {
        throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status)
      }
      if (response.status === 401) {
        sawUnauthorized = true
        continue
      }
      if (response.status === 404) {
        sawNotFound = true
        continue
      }
      throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status)
    }

    if (sawUnauthorized) {
      throw new ZephyrError(
        'Zephyr rejected ZEPHYR_API_KEY in all supported regions. Confirm that the key is active and the Jira project is accessible.',
        401
      )
    }
    if (sawNotFound) {
      throw new ZephyrError(`Jira project ${projectKey} was not found or is inaccessible in Zephyr`, 404)
    }
    throw new ZephyrError('Could not locate the Jira project in Zephyr', 502)
  }

  private async request<T>(path: string, body?: unknown): Promise<T> {
    if (!this.baseUrl) throw new ZephyrError('Locate the Zephyr project before making API requests', 500)
    const { response, data } = await this.send(`${this.baseUrl}${path}`, body)
    if (!response.ok) {
      throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status)
    }
    return data as T
  }

  async createTestCase(input: ZephyrTestCaseInput): Promise<ZephyrTestCaseResponse> {
    const response = await this.request<unknown>('/testcases', input)
    if (typeof response !== 'object' || response === null || !('key' in response) || typeof response.key !== 'string') {
      throw new ZephyrError('Zephyr did not return a test case key after creation', 502)
    }
    return { key: response.key }
  }

  async createTestSteps(testCaseKey: string, steps: ZephyrInlineStep[]): Promise<void> {
    await this.request(
      `/testcases/${encodeURIComponent(testCaseKey)}/teststeps`,
      {
        mode: 'OVERWRITE',
        items: steps.map(inline => ({ inline }))
      }
    )
  }
}
