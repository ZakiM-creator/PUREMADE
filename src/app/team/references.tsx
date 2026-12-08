import { useMemo, useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";

import { TeamPage } from "@/components/TeamPage";
import { referenceGuides, type ReferenceGuide } from "@/src/lib/reference-guides";

const archives = [
  { id: "archive", title: "Arsip desain", description: "Temukan hasil desain yang sudah disetujui.", detail: "Arsip desain belum terhubung. Hasil desain yang disetujui akan dapat dikumpulkan di sini pada pengembangan berikutnya." },
  { id: "links", title: "Tautan desain", description: "Akses tautan Canva, Drive, dan sumber kerja tim.", detail: "Tautan desain belum terhubung. Tautan kerja tim dapat dikelola di sini pada pengembangan berikutnya." },
];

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
  const visibleArchives = archives.filter((item) => `${item.title} ${item.description} ${item.detail}`.toLocaleLowerCase("id-ID").includes(term));

  function toggle(id: string) {
    setLinkError("");
    setExpanded((current) => current === id ? "" : id);
  }

  return (
    <TeamPage title="Panduan dan referensi" active="Referensi">
      <View className="mx-auto w-full max-w-2xl gap-6">
        <Text className="text-sm leading-6 text-muted">Pelajari dasar desain dan temukan referensi untuk pekerjaan tim.</Text>
        <TextInput
          accessibilityLabel="Cari panduan atau arsip"
          className="min-h-12 rounded-full border border-line bg-white px-4 text-base text-ink"
          onChangeText={setQuery}
          placeholder="Cari materi atau referensi"
          placeholderTextColor="#73777F"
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
          {visibleGuides.length === 0 ? <Text className="rounded-xl bg-white p-4 text-sm text-muted">Tidak ada materi yang cocok.</Text> : null}
        </View>

        <View className="gap-3 border-t border-line pt-5">
          <View className="gap-1">
            <Text accessibilityRole="header" className="text-xl font-bold text-ink">Arsip</Text>
            <Text className="text-sm leading-5 text-muted">Tempat untuk hasil dan tautan kerja tim.</Text>
          </View>
          {visibleArchives.map((item) => {
            const isOpen = expanded === item.id;
            return (
              <View key={item.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                  accessibilityLabel={`${isOpen ? "Tutup" : "Buka"} ${item.title}`} onPress={() => toggle(item.id)}
                  className="gap-2 p-5 active:bg-canvas">
                  <View className="flex-row items-center gap-3">
                    <Text className="flex-1 text-lg font-semibold text-ink">{item.title}</Text>
                    <Text className="text-lg text-muted">{isOpen ? "−" : "+"}</Text>
                  </View>
                  <Text className="text-sm leading-6 text-muted">{item.description}</Text>
                </Pressable>
                {isOpen ? <Text className="border-t border-line px-5 py-4 text-sm leading-6 text-muted">{item.detail}</Text> : null}
              </View>
            );
          })}
          {visibleArchives.length === 0 ? <Text className="rounded-xl bg-white p-4 text-sm text-muted">Tidak ada arsip yang cocok.</Text> : null}
        </View>
      </View>
    </TeamPage>
  );
}

function GuideCard({ guide, expanded, onToggle, onOpenSource, linkError }: {
  guide: ReferenceGuide; expanded: boolean; onToggle: () => void; onOpenSource: (url: string) => void; linkError: string;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-white">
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
            {linkError ? <Text accessibilityRole="alert" className="text-sm text-red-700">{linkError}</Text> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
