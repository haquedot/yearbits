"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ShieldCheck, Sparkles } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Flex } from "@/components/ui/flex"
import { Form } from "@/components/ui/form"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { PlatformIcon } from "@/components/ui/platform-icon"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { MIN_SUPPORTED_YEAR } from "@/config/app"
import {
  createProfileLookupSchema,
  getPlatformMetadata,
  getSupportedYearsDescending,
  parseProfileUsernameInput,
  type PlatformId,
  type ProfileLookupFormValues,
} from "@/features/wrapped"
import { getCurrentUtcYear } from "@/lib/dates"

export interface ProfileLookupFormProps {
  platform?: PlatformId
  defaultYear?: number
}

export function ProfileLookupForm({
  platform = "github",
  defaultYear,
}: ProfileLookupFormProps) {
  const router = useRouter()
  const [isNavigating, setIsNavigating] = React.useState(false)

  const platformMeta = getPlatformMetadata(platform)
  const minYear = platformMeta?.minYear ?? MIN_SUPPORTED_YEAR
  const currentUtcYear = React.useMemo(() => getCurrentUtcYear(), [])
  const resolvedDefaultYear = defaultYear ?? currentUtcYear
  const years = React.useMemo(
    () => getSupportedYearsDescending(new Date(), minYear),
    [minYear]
  )
  const formSchema = React.useMemo(
    () => createProfileLookupSchema(new Date(), minYear),
    [minYear]
  )

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileLookupFormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: {
      platform,
      username: "",
      year: resolvedDefaultYear,
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const watchedYear = useWatch({ control, name: "year" })
  const selectedYear = watchedYear || resolvedDefaultYear
  const busy = isSubmitting || isNavigating

  const onSubmit = (values: ProfileLookupFormValues) => {
    if (busy) {
      return
    }
    const parsed = parseProfileUsernameInput(values.username)
    if (!parsed.ok) {
      return
    }
    setIsNavigating(true)
    const targetUrl = `/${values.platform}/${encodeURIComponent(parsed.normalizedUsername)}/${values.year}`
    router.push(targetUrl)
  }

  return (
    <Form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Generate annual GitHub recap"
    >
      <Stack gap="sm">
        <Surface
          className="sm:rounded-full sm:border sm:border-border/80 sm:bg-card sm:p-1.5 sm:shadow-tactile-md"
        >
          <Flex
            direction="responsive-row"
            align="stretch"
            gap="sm"
            className="w-full sm:gap-1.5"
          >
            <Field
              className="flex-1 gap-0 rounded-full border border-border/80 bg-card/95 p-1 shadow-tactile-md sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
              data-invalid={Boolean(errors.username)}
            >
              <FieldLabel htmlFor="yearbits-username-input" className="sr-only">
                GitHub username or profile URL
              </FieldLabel>
              <InputGroup className="h-11 rounded-full border-0 bg-transparent shadow-none">
                <InputGroupAddon align="inline-start" className="pl-3.5">
                  <PlatformIcon name="github" className="size-4 text-primary" />
                </InputGroupAddon>
                <InputGroupInput
                  id="yearbits-username-input"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter GitHub username or URL"
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby="yearbits-lookup-privacy"
                  disabled={busy}
                  className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                  {...register("username")}
                />
              </InputGroup>
            </Field>

            <Flex gap="sm" align="center" className="shrink-0 sm:gap-1.5">
              <Field
                className="w-32 gap-0 rounded-full border border-border/80 bg-card/95 p-1 shadow-tactile-sm sm:w-28 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
                data-invalid={Boolean(errors.year)}
              >
                <FieldLabel htmlFor="yearbits-year-select" className="sr-only">
                  Recap calendar year (UTC)
                </FieldLabel>
                <Controller
                  control={control}
                  name="year"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(nextValue) =>
                        field.onChange(Number(nextValue))
                      }
                      disabled={busy}
                    >
                      <SelectTrigger
                        id="yearbits-year-select"
                        aria-label="Select recap year"
                        className="h-10 w-full rounded-full border-0 shadow-none sm:h-11 sm:border sm:border-border/70"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {years.map((yearOption) => (
                          <SelectItem key={yearOption} value={String(yearOption)}>
                            {yearOption}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>

              <Button
                type="submit"
                variant="default"
                size="lg"
                disabled={busy}
                className="h-12 flex-1 gap-2 rounded-full px-5 shadow-tactile-md sm:h-11 sm:flex-none sm:shadow-none"
              >
                {busy ? (
                  <Spinner className="size-4 text-primary-foreground" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
                <Text
                  as="span"
                  size="sm"
                  weight="semibold"
                  className="text-primary-foreground"
                >
                  {busy ? "Generating..." : `${selectedYear} Yearbits`}
                </Text>
              </Button>
            </Flex>
          </Flex>
        </Surface>

        {(errors.username || errors.year) && (
          <FieldError
            errors={[errors.username, errors.year].filter(Boolean)}
            className="px-2"
          />
        )}

        <FieldDescription
          id="yearbits-lookup-privacy"
          className="flex flex-wrap items-center gap-1.5 px-1"
        >
          <ShieldCheck
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <Text as="span" size="xs" tone="muted">
            Public GitHub profiles only · Defaults to {currentUtcYear} UTC · No account login or private permissions
          </Text>
        </FieldDescription>
      </Stack>
    </Form>
  )
}

