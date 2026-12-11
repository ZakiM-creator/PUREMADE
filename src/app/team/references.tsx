import colors from "@/src/lib/colors.json";
import { useMemo, useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";

import { ReferenceArchive } from "@/components/ReferenceArchive";
import { TeamPage } from "@/components/TeamPage";
import { referenceGuides, type ReferenceGuide } from "@/src/lib/reference-guides";

export default function ReferencesScreen() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState("");
  const [linkError, setLinkError] = useState("");
  const term = query.trim().toLocaleLowerCase("id-ID");
  const visibleGuides = useMemo(() => referenceGuides.filter((guide) => {
    const content = [guide.title, guide.summary, guide.category,
      ...guide.sections.flatMap((section) => [section.title, ...section.paragraphs, ...(section.tips ?? [])]),
      ...guide.sources.map((source) => source.name)].join(" ").toLocaleLowerCase("id-ID");
    return content.includes(term);
  }), [term]);

  function toggle(id: string) {
    setLinkError("");
    setExpanded((current) => current === id ? "" : id);
  }

  return (
    <TeamPage title="Panduan dan referensi" active="Referensi">
      {(profile) => (
        <View className="mx-auto w-full max-w-2xl gap-6">
          <Text className="text-sm leading-6 text-muted">Pelajari dasar desain dan temukan referensi untuk pekerjaan tim.</Text>
          <TextInput
            accessibilityLabel="Cari panduan atau arsip"
            className="min-h-12 rounded-full border border-line bg-surface px-4 text-base text-ink"
            onChangeText={setQuery}
            placeholder="Cari materi atau referensi"
            placeholderTextColor={colors.muted}
            value={query}
            returnKeyType="search"
          />

          <View className="gap-3">
            <View className="gap-1">
              <Text accessibilityRole="header" className="text-xl font-bold text-ink">Panduan materi</Text>
              <Text className="text-sm leading-5 text-muted">Pilih materi untuk membaca penjelasan dan sumbernya.</Text>
            </View>
            {visibleGuides.map((guide) => (
              <GuideCard key={guide.id} guide={guide} expanded={expanded === guide.id} onToggle={() => toggle(guide.id)}
                linkError={linkError} onOpenSource={(url) => {
                  setLinkError("");
                  void Linking.openURL(url).catch(() => setLinkError("Sumber belum dapat dibuka. Periksa koneksi dan coba lagi."));
                }} />
            ))}
            {visibleGuides.length === 0 ? <Text className="rounded-xl bg-surface p-4 text-sm text-muted">Tidak ada materi yang cocok.</Text> : null}
          </View>

          <ReferenceArchive profile={profile} term={term} expanded={expanded} onToggle={toggle} />
        </View>
      )}
    </TeamPage>
  );
}

function GuideCard({ guide, expanded, onToggle, onOpenSource, linkError }: {
  guide: ReferenceGuide; expanded: boolean; onToggle: () => void; onOpenSource: (url: string) => void; linkError: string;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        accessibilityLabel={`${expanded ? "Tutup" : "Baca"} ${guide.title}`} onPress={onToggle}
        className="gap-3 p-5 active:bg-canvas">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="overflow-hidden rounded-full bg-soft px-3 py-1 text-xs font-semibold text-ink">{guide.category}</Text>
          <Text className="text-xs text-muted">{guide.readingTime} membaca</Text>
        </View>
        <View className="flex-row items-start gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-lg font-bold text-ink">{guide.title}</Text>
            <Text className="text-sm leading-6 text-muted">{guide.summary}</Text>
          </View>
          <Text className="text-lg text-muted">{expanded ? "−" : "+"}</Text>
        </View>
        <Text className="text-sm font-semibold text-ink">{expanded ? "Tutup materi" : "Baca materi"}</Text>
      </Pressable>
      {expanded ? (
        <View className="gap-5 border-t border-line px-5 py-5">
          {guide.sections.map((section) => (
            <View key={section.title} className="gap-2">
              <Text accessibilityRole="header" className="text-base font-bold text-ink">{section.title}</Text>
              {section.paragraphs.map((paragraph) => <Text key={paragraph} className="text-base leading-6 text-ink">{paragraph}</Text>)}
              {section.tips?.map((tip) => (
                <View key={tip} className="flex-row gap-2">
                  <Text className="text-base text-ink">•</Text>
                  <Text className="flex-1 text-base leading-6 text-ink">{tip}</Text>
                </View>
              ))}
            </View>
          ))}
          <View className="gap-2 rounded-xl bg-soft p-4">
            <Text accessibilityRole="header" className="text-base font-bold text-ink">Sumber bacaan</Text>
            <Text className="text-xs leading-5 text-muted">Ditinjau 8 Desember 2026. Informasi platform dapat berubah.</Text>
            {guide.sources.map((source) => (
              <Pressable key={source.url} accessibilityRole="button" accessibilityLabel={`Buka sumber ${source.name}`}
                className="min-h-11 justify-center" onPress={() => onOpenSource(source.url)}>
                <Text className="text-sm font-semibold leading-5 text-ink underline">{source.name} ↗</Text>
              </Pressable>
            ))}
            {linkError ? <Text accessibilityRole="alert" className="text-sm text-danger">{linkError}</Text> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
