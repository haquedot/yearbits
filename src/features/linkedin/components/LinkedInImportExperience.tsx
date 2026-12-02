"use client";

import * as React from "react";
import { RotateCcw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Flex } from "@/components/ui/flex";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Stack } from "@/components/ui/stack";
import { Text } from "@/components/ui/text";
import { StoryPlayer } from "@/features/story-player";
import type { Recap } from "@/features/wrapped";
import { buildLinkedInRecapFromArchive } from "../analytics/build-linkedin-recap";
import {
  parseLinkedInCsv,
  type LinkedInArchiveInput,
} from "../domain/linkedin-import.schema";

const SAMPLE_LINKEDIN_ARCHIVE: LinkedInArchiveInput = {
  username: "career_builder",
  displayName: "Career Builder",
  activities: [
    { date: "2026-01-10", kind: "share" },
    { date: "2026-01-22", kind: "comment" },
    { date: "2026-02-04", kind: "share" },
    { date: "2026-02-19", kind: "reaction" },
    { date: "2026-03-08", kind: "connection" },
    { date: "2026-03-15", kind: "share" },
    { date: "2026-04-12", kind: "comment" },
    { date: "2026-05-20", kind: "share" },
    { date: "2026-06-11", kind: "reaction" },
    { date: "2026-07-09", kind: "share" },
    { date: "2026-08-18", kind: "connection" },
    { date: "2026-09-24", kind: "share" },
    { date: "2026-10-14", kind: "comment" },
    { date: "2026-11-05", kind: "share" },
  ],
};

function getSelectableYears(): number[] {
  const currentYear = new Date().getUTCFullYear();
  const years: number[] = [];
  for (let y = currentYear; y >= 2010; y -= 1) {
    years.push(y);
  }
  return years;
}

export function LinkedInImportExperience() {
  const [selectedYear, setSelectedYear] = React.useState<number>(() =>
    new Date().getUTCFullYear(),
  );
  const [recap, setRecap] = React.useState<Recap | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const years = React.useMemo(() => getSelectableYears(), []);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      const kind = lower.includes("comment")
        ? "comment"
        : lower.includes("reaction")
          ? "reaction"
          : lower.includes("connection")
            ? "connection"
            : "share";
      const archive = parseLinkedInCsv(text, kind);
      const built = buildLinkedInRecapFromArchive(archive, selectedYear);
      setRecap(built);
    } catch (err) {
      setRecap(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to parse the selected LinkedIn CSV file.",
      );
    }
  };

  const handleLoadSample = () => {
    setError(null);
    setFileName("sample-linkedin-2026.csv");
    try {
      const built = buildLinkedInRecapFromArchive(
        SAMPLE_LINKEDIN_ARCHIVE,
        selectedYear,
      );
      setRecap(built);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to build sample LinkedIn recap.",
      );
    }
  };

  const handleReset = () => {
    setRecap(null);
    setError(null);
    setFileName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (recap) {
    return (
      <Stack gap="lg">
        <Flex align="center" justify="between" wrap="wrap" gap="md">
          <Flex align="center" gap="sm" wrap="wrap">
            <Badge variant="secondary">Local CSV Import</Badge>
            {fileName ? (
              <Text tone="muted" size="sm">
                Loaded from {fileName}
              </Text>
            ) : null}
          </Flex>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Import Another File
          </Button>
        </Flex>
        <StoryPlayer recap={recap} isDemo={false} exitHref="/linkedin" />
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <Card>
        <CardHeader>
          <Flex align="center" justify="between" wrap="wrap" gap="sm">
            <Badge variant="secondary">100% Client-Side Import</Badge>
            <Badge variant="outline">UTC Calendar</Badge>
          </Flex>
          <CardTitle>
            <Heading level={2} size="h2">
              Import your LinkedIn CSV export
            </Heading>
          </CardTitle>
          <CardDescription>
            Upload a CSV file from your LinkedIn Data Export (e.g., Shares.csv,
            Comments.csv, Reactions.csv, or Connections.csv). Everything is
            parsed locally in your browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            <Flex align="end" gap="md" wrap="wrap">
              <Stack gap="xs" className="min-w-[140px]">
                <Text size="sm" weight="medium">
                  Recap Year (UTC)
                </Text>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(val: string | null) => {
                    if (val) setSelectedYear(Number(val));
                  }}
                >
                  <SelectTrigger aria-label="Select LinkedIn recap year">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Stack>

              <Stack gap="xs" className="flex-1 min-w-[220px]">
                <Text size="sm" weight="medium">
                  LinkedIn CSV File (max 2 MB)
                </Text>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Upload LinkedIn CSV export"
                  onChange={handleFileChange}
                />
              </Stack>
            </Flex>

            {error ? (
              <Alert variant="destructive">
                <AlertTitle>Import failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Flex align="center" gap="sm" wrap="wrap">
              <Button
                type="button"
                variant="default"
                onClick={handleLoadSample}
              >
                <Sparkles className="h-4 w-4" />
                Load Sample LinkedIn Recap
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Choose CSV File
              </Button>
            </Flex>

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertTitle>Privacy &amp; Compliance</AlertTitle>
              <AlertDescription>
                Yearbits never scrapes LinkedIn or accesses your account. Your
                CSV file stays in memory in your browser tab.
              </AlertDescription>
            </Alert>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}

