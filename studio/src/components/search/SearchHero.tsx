"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  Link as LinkIcon,
  MapPin,
  Sparkles,
  TrendingUp,
  BadgeCheck,
  Users,
  ChevronDown,
  BarChart3,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface SearchHeroProps {
  onSearch: (results: any) => void;
}

const quickFilters = [
  { id: "platforms", label: "Platforms", icon: TrendingUp },
  { id: "niches", label: "Niches", icon: Sparkles },
  { id: "locations", label: "Locations", icon: MapPin },
  { id: "audienceSizes", label: "Audience Size", icon: Users },
  { id: "engagementRates", label: "Engagement", icon: BarChart3 },
  { id: "genderMajorities", label: "Gender", icon: Users },
  { id: "ageRanges", label: "Age Range", icon: Users },
  { id: "languages", label: "Languages", icon: BadgeCheck },
];

export function SearchHero({
  onSearch,
}: SearchHeroProps) {
  const { toast } = useToast();

  const filtersRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");

  const [isSearching, setIsSearching] =
    useState(false);

  const [isScraping, setIsScraping] =
    useState(false);

  const [openQuickMenu, setOpenQuickMenu] =
    useState<string | null>(null);

  // ─────────────────────────────────────
  // MULTI SELECT FILTER STATES
  // ─────────────────────────────────────

  const [selectedPlatforms, setSelectedPlatforms] =
    useState<string[]>([]);

  const [selectedNiches, setSelectedNiches] =
    useState<string[]>([]);

  const [
    selectedLocations,
    setSelectedLocations,
  ] = useState<string[]>([]);

  const [
    selectedAudienceSizes,
    setSelectedAudienceSizes,
  ] = useState<string[]>([]);

  const [
    selectedEngagementRates,
    setSelectedEngagementRates,
  ] = useState<string[]>([]);

  const [
    selectedGenderMajorities,
    setSelectedGenderMajorities,
  ] = useState<string[]>([]);

  const [selectedAgeRanges, setSelectedAgeRanges] =
    useState<string[]>([]);

  const [selectedLanguages, setSelectedLanguages] =
    useState<string[]>([]);

  // ─────────────────────────────────────
  // CLICK OUTSIDE
  // ─────────────────────────────────────

  useEffect(() => {
    const handleClickOutside = (
      e: MouseEvent
    ) => {
      if (
        filtersRef.current &&
        !filtersRef.current.contains(
          e.target as Node
        )
      ) {
        setOpenQuickMenu(null);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // ─────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────

  const isUrl = (str: string) => {
    try {
      const url = new URL(str);

      return (
        url.protocol === "http:" ||
        url.protocol === "https:"
      );
    } catch {
      return false;
    }
  };

  const toggleSelection = (
    value: string,
    selected: string[],
    setter: React.Dispatch<
      React.SetStateAction<string[]>
    >
  ) => {
    setter((prev) =>
      prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value]
    );
  };

  const clearAllFilters = () => {
    setSelectedPlatforms([]);
    setSelectedNiches([]);
    setSelectedLocations([]);
    setSelectedAudienceSizes([]);
    setSelectedEngagementRates([]);
    setSelectedGenderMajorities([]);
    setSelectedAgeRanges([]);
    setSelectedLanguages([]);
  };

  // ─────────────────────────────────────
  // SEARCH
  // ─────────────────────────────────────

  const handleSearch = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (!query.trim()) return;

    if (isSearching || isScraping) return;

    if (isUrl(query)) {
      await handleScrape(query);
      return;
    }

    setIsSearching(true);

    try {
      const payload = {
        query: query.trim(),

        filters: {
          platforms: selectedPlatforms,
          niches: selectedNiches,
          locations: selectedLocations,
          audienceSizes:
            selectedAudienceSizes,
          engagementRates:
            selectedEngagementRates,
          genderMajorities:
            selectedGenderMajorities,
          ageRanges: selectedAgeRanges,
          languages: selectedLanguages,
        },
      };

      const response = await fetch(
        "/api/search",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(payload),
        }
      );

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          "Invalid server response"
        );
      }

      if (!response.ok) {
        throw new Error(
          result?.error ||
          `Search failed (${response.status})`
        );
      }

      onSearch(result.results ?? result);
    } catch (error: any) {
      console.error(
        "[SEARCH ERROR]",
        error
      );

      toast({
        variant: "destructive",
        title: "Search Failed",
        description:
          error.message ||
          "Please try again.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  // ─────────────────────────────────────
  // SCRAPE
  // ─────────────────────────────────────

  const handleScrape = async (
    url: string
  ) => {
    setIsScraping(true);

    try {
      const creatorId =
        crypto.randomUUID();

      const res = await fetch(
        "/api/ingest",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            url,
            creatorId,
          }),
        }
      );

      const result = await res.json();

      if (!res.ok) {
        throw new Error(
          result.error ||
          "Failed to extract data"
        );
      }

      toast({
        title: "Scrape Complete",
        description: `Imported ${result.count || 0
          } records.`,
      });

      onSearch(null);

      setQuery("");
    } catch (error: any) {
      console.error(
        "Scrape failed:",
        error
      );

      toast({
        variant: "destructive",
        title: "Scrape Failed",
        description:
          error.message ||
          "Could not extract data.",
      });
    } finally {
      setIsScraping(false);
    }
  };

  // ─────────────────────────────────────
  // OPTIONS
  // ─────────────────────────────────────

  const platformOptions = [
    "instagram",
    "tiktok",
    "youtube",

  ];

  const nicheOptions = [
    "fashion",
    "beauty",
    "food",
    "fitness",
    "travel",
    "gaming",
    "finance",
    "tech",
  ];

  const locationOptions = [
    "gauteng",
    "western cape",
    "kwazulu-natal",
    "limpopo",
    "free state",
    "north west",
    "northern cape",
    "mpumalanga",
    "eastern cape",
  ];

  const audienceSizeOptions = [
    "10k-50k",
    "50k-100k",
    "100k-500k",
    "500k-1m",
    "1m+",
  ];

  const engagementOptions = [
    "1-3",
    "3-5",
    "5-10",
    "10-20",
    "20+",
  ];

  const genderOptions = [
    "male",
    "female",
    "mixed",
  ];

  const ageOptions = [
    "13-17",
    "18-24",
    "25-34",
    "35-44",
    "45+",
  ];

  const languageOptions = [
    "english",
    "zulu",
    "xhosa",
    "afrikaans",
    "tshivenda",
    "sotho",
    "tsonga",
    "ndebele",
  ];

  // ─────────────────────────────────────
  // RENDER HELPERS
  // ─────────────────────────────────────

  const renderMultiSelectMenu = (
    title: string,
    options: string[],
    selected: string[],
    setter: React.Dispatch<
      React.SetStateAction<string[]>
    >
  ) => {
    return (
      <div className="absolute left-0 top-14 z-20 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
        <label className="mb-3 block text-sm font-semibold text-slate-700">
          {title}
        </label>

        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const active =
              selected.includes(option);

            return (
              <button
                key={option}
                type="button"
                onClick={() =>
                  toggleSelection(
                    option,
                    selected,
                    setter
                  )
                }
                className={`rounded-full border px-4 py-2 text-sm font-medium transition-all ${active
                  ? "border-primary bg-primary text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-primary hover:text-primary"
                  }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // ─────────────────────────────────────
  // ACTIVE FILTER COUNT
  // ─────────────────────────────────────

  const totalActiveFilters =
    selectedPlatforms.length +
    selectedNiches.length +
    selectedLocations.length +
    selectedAudienceSizes.length +
    selectedEngagementRates.length +
    selectedGenderMajorities.length +
    selectedAgeRanges.length +
    selectedLanguages.length;

  const placeholderText =
    query.startsWith("http")
      ? "Paste creator profile URL..."
      : "Search creators, niches, platforms, or keywords...";

  return (
    <div className="relative w-full">
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white py-16 md:py-24">
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-40" />

        <div className="relative mx-auto max-w-6xl px-4">
          {/* HEADER */}
          <div className="mb-6 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
              <BadgeCheck className="h-4 w-4" />

              <span>
                SA&apos;s Premier Creator
                Discovery Engine
              </span>
            </div>
          </div>

          {/* TITLE */}
          <div className="mb-6 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl lg:text-6xl">
              Find Verified SA{" "}
              <span className="bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                Creators
              </span>
            </h1>
          </div>

          {/* SUBTITLE */}
          <p className="mx-auto mb-10 max-w-2xl text-center text-lg text-slate-600">
            Discover creators by
            platform, niche, location,
            audience quality, and
            engagement performance.
          </p>

          {/* SEARCH */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mb-8 max-w-4xl"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/50">
              <div className="pl-4 text-slate-400">
                {isUrl(query) ? (
                  <LinkIcon className="h-5 w-5 text-primary" />
                ) : (
                  <Search className="h-5 w-5" />
                )}
              </div>

              <Input
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder={
                  placeholderText
                }
                className="flex-1 border-none bg-transparent text-base shadow-none focus-visible:ring-0 md:text-lg"
              />

              <button
                type="submit"
                disabled={
                  isSearching ||
                  isScraping ||
                  !query.trim()
                }
                className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {isSearching ||
                  isScraping ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>
                      {isUrl(query)
                        ? "Scrape"
                        : "Search"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* FILTERS */}
          <div
            ref={filtersRef}
            className="mb-8"
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              {quickFilters.map(
                (filter) => {
                  const Icon =
                    filter.icon;

                  return (
                    <div
                      key={filter.id}
                      className="relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenQuickMenu(
                            openQuickMenu ===
                              filter.id
                              ? null
                              : filter.id
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-all hover:border-primary hover:text-primary"
                      >
                        <Icon className="h-4 w-4" />

                        <span>
                          {
                            filter.label
                          }
                        </span>

                        <ChevronDown className="h-4 w-4" />
                      </button>

                      {filter.id ===
                        "platforms" &&
                        openQuickMenu ===
                        "platforms" &&
                        renderMultiSelectMenu(
                          "Select Platforms",
                          platformOptions,
                          selectedPlatforms,
                          setSelectedPlatforms
                        )}

                      {filter.id ===
                        "niches" &&
                        openQuickMenu ===
                        "niches" &&
                        renderMultiSelectMenu(
                          "Select Niches",
                          nicheOptions,
                          selectedNiches,
                          setSelectedNiches
                        )}

                      {filter.id ===
                        "locations" &&
                        openQuickMenu ===
                        "locations" &&
                        renderMultiSelectMenu(
                          "Select Locations",
                          locationOptions,
                          selectedLocations,
                          setSelectedLocations
                        )}

                      {filter.id ===
                        "audienceSizes" &&
                        openQuickMenu ===
                        "audienceSizes" &&
                        renderMultiSelectMenu(
                          "Audience Size",
                          audienceSizeOptions,
                          selectedAudienceSizes,
                          setSelectedAudienceSizes
                        )}

                      {filter.id ===
                        "engagementRates" &&
                        openQuickMenu ===
                        "engagementRates" &&
                        renderMultiSelectMenu(
                          "Engagement Rate",
                          engagementOptions,
                          selectedEngagementRates,
                          setSelectedEngagementRates
                        )}

                      {filter.id ===
                        "genderMajorities" &&
                        openQuickMenu ===
                        "genderMajorities" &&
                        renderMultiSelectMenu(
                          "Gender Majority",
                          genderOptions,
                          selectedGenderMajorities,
                          setSelectedGenderMajorities
                        )}

                      {filter.id ===
                        "ageRanges" &&
                        openQuickMenu ===
                        "ageRanges" &&
                        renderMultiSelectMenu(
                          "Age Ranges",
                          ageOptions,
                          selectedAgeRanges,
                          setSelectedAgeRanges
                        )}

                      {filter.id ===
                        "languages" &&
                        openQuickMenu ===
                        "languages" &&
                        renderMultiSelectMenu(
                          "Languages",
                          languageOptions,
                          selectedLanguages,
                          setSelectedLanguages
                        )}
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* ACTIVE FILTERS */}
          {totalActiveFilters > 0 && (
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2">
              <span className="text-sm font-medium text-slate-500">
                Active Filters:
              </span>

              {[
                ...selectedPlatforms,
                ...selectedNiches,
                ...selectedLocations,
                ...selectedAudienceSizes,
                ...selectedEngagementRates,
                ...selectedGenderMajorities,
                ...selectedAgeRanges,
                ...selectedLanguages,
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-white"
                >
                  {item}

                  <X className="h-3 w-3" />
                </span>
              ))}

              <button
                type="button"
                onClick={clearAllFilters}
                className="ml-2 text-sm font-medium text-red-500 hover:text-red-600"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}