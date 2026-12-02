"use client";

import * as React from "react";
import { Upload, Sparkles, RotateCcw, ShieldCheck } from "lucide-react";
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
import { buildLeetCodeRecapFromArchive } from "../analytics/build-leetcode-recap";
import { parseLeetCodeArchiveJson } from "../domain/leetcode-import.schema";

const SAMPLE_LEETCODE_ARCHIVE = {
  username: "algo_explorer",
  displayName: "Algo Explorer",
  easySolved: 142,
  mediumSolved: 198,
  hardSolved: 45,
  totalSolved: 385,
  submissionCalendar: {
    "2026-01-05": 4,
    "2026-01-12": 6,
    "2026-02-03": 5,
    "2026-02-18": 8,
    "2026-03-07": 7,
    "2026-03-21": 10,
    "2026-04-11": 6,
    "2026-05-09": 9,
    "2026-06-14": 12,
    "2026-07-02": 5,
    "2026-08-19": 11,
    "2026-09-25": 8,
    "2026-10-10": 14,
    "2026-11-04": 9,
  },
};

function getSelectableYears(): number[] {
  const currentYear = new Date().getUTCFullYear();
  const years: number[] = [];
  for (let y = currentYear; y >= 2015; y -= 1) {
    years.push(y);
  }
  return years;
}

export function LeetCodeImportExperience() {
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
      const archive = parseLeetCodeArchiveJson(text);
      const built = buildLeetCodeRecapFromArchive(archive, selectedYear);
      setRecap(built);
    } catch (err) {
      setRecap(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to parse the selected LeetCode JSON file.",
      );
    }
  };

  const handleLoadSample = () => {
    setError(null);
    setFileName("sample-leetcode-2026.json");
    try {
      const built = buildLeetCodeRecapFromArchive(
        SAMPLE_LEETCODE_ARCHIVE,
        selectedYear,
      );
      setRecap(built);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to build sample LeetCode recap.",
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
            <Badge variant="secondary">Local Import</Badge>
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
        <StoryPlayer recap={recap} isDemo={false} exitHref="/leetcode" />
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
              Import your LeetCode JSON archive
            </Heading>
          </CardTitle>
          <CardDescription>
            Upload a JSON file containing your submission calendar or
            submissions list. Everything is parsed locally in your browser — no
            scraping, no credentials, and no server uploads.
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
                  <SelectTrigger aria-label="Select LeetCode recap year">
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
                  LeetCode JSON File (max 2 MB)
                </Text>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  aria-label="Upload LeetCode JSON archive"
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
                Load Sample LeetCode Recap
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Choose JSON File
              </Button>
            </Flex>

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertTitle>Privacy &amp; Compliance</AlertTitle>
              <AlertDescription>
                Yearbits never scrapes LeetCode or calls unofficial GraphQL
                endpoints. Your JSON file stays in memory in your browser tab.
              </AlertDescription>
            </Alert>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}

