import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const pushMock = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}))

import { ProfileLookupForm } from "@/features/landing/components/profile-lookup-form"
import { getCurrentUtcYear } from "@/lib/dates"

describe("ProfileLookupForm validation & navigation", () => {
  beforeEach(() => {
    pushMock.mockReset()
  })

  it("rejects empty inputs, repository URLs, and non-GitHub hosts without navigating", async () => {
    render(<ProfileLookupForm platform="github" />)

    const submit = screen.getByRole("button", {
      name: new RegExp(`${getCurrentUtcYear()} Yearbits`),
    })
    const input = screen.getByLabelText(/GitHub username or profile URL/i)

    fireEvent.click(submit)
    expect(
      await screen.findByText(/Enter a GitHub username or profile URL/i)
    ).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()

    fireEvent.change(input, {
      target: { value: "https://github.com/octocat/Spoon-Knife" },
    })
    fireEvent.click(submit)
    expect(
      await screen.findByText(/not a repository or subpath/i)
    ).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()

    fireEvent.change(input, {
      target: { value: "https://gitlab.com/octocat" },
    })
    fireEvent.click(submit)
    expect(
      await screen.findByText(/Only https:\/\/github.com profile URLs/i)
    ).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it("normalizes canonical GitHub profile URLs and prevents duplicate submission", async () => {
    render(<ProfileLookupForm platform="github" defaultYear={2025} />)

    const input = screen.getByLabelText(/GitHub username or profile URL/i)
    fireEvent.change(input, {
      target: { value: "https://github.com/Torvalds" },
    })

    const submit = screen.getByRole("button", { name: /2025 Yearbits/i })
    fireEvent.click(submit)

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledTimes(1)
    })
    expect(pushMock).toHaveBeenCalledWith("/github/torvalds/2025")

    // Second click while navigating does not trigger duplicate push
    fireEvent.click(submit)
    expect(pushMock).toHaveBeenCalledTimes(1)
  })
})

