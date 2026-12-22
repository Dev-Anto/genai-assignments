import express from 'express'
import { z } from 'zod'

export const authRouter = express.Router()

const allowedUsernames = ['QATestUser_1', 'QATestUser_2', 'QATestUser_3']
const allowedPassword = 'Test@1234'

const LoginSchema = z.object({
  username: z.string().min(4, 'Username must be at least 4 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters')
})

authRouter.post('/login', (req, res) => {
  const result = LoginSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.issues.map(issue => issue.message).join(', ') })
    return
  }

  const { username, password } = result.data
  const matchedUsername = allowedUsernames.find(
    allowedUsername => allowedUsername.toLowerCase() === username.toLowerCase()
  )

  if (!matchedUsername || password !== allowedPassword) {
    res.status(401).json({ error: 'Invalid username or password' })
    return
  }

  res.json({ authenticated: true, username: matchedUsername })
})
