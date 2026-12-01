import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// Allow server-only modules to be imported in Vitest unit/integration tests
vi.mock("server-only", () => ({}))

afterEach(() => {
  cleanup()
})

