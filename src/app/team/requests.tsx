import colors from "@/src/lib/colors.json";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { formatRequestDate, IncomingRequestDetails, type IncomingRequest } from "@/components/IncomingRequestDetails";
import { Screen } from "@/components/Screen";
import { supabase } from "@/src/lib/supabase";
import { TEAM_ROLES } from "@/src/lib/team-role";
import { useTeamSession } from "@/src/lib/useTeamSession";

const pageSize = 12;

export default function IncomingRequestsScreen() {
  const { profile, loading } = useTeamSession();
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [total, setTotal] = useState(0);
  const [pending, setPending] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [expanded, setExpanded] = useState("");

  useEffect(() => {
    if (!profile || !supabase) return;
    const controller = new AbortController();
    const offset = page * pageSize;
    const client = supabase;
    function selectRequests(includeFinal: boolean) {
      let selection = client.from("design_requests")
        .select(`id,created_at,title,design_type,needed_on,requester_name,unit,contact,brief,material_link,attachments${includeFinal ? ",final_file,draft_file,review_state,revision_note,review_version,submitted_at" : ""}`, { count: "exact" })
        .order("created_at", { ascending: false }).order("id");
      if (query) {
        const pattern = JSON.stringify("%" + query.replace(/[\\%_*]/g, "\\$&") + "%");
        selection = selection.or(["title", "requester_name", "unit", "design_type"]
          .map((column) => column + ".ilike." + pattern).join(","));
      }
      return selection.range(offset, offset + pageSize - 1).abortSignal(controller.signal);
    }
    function showLoadError() {
      if (controller.signal.aborted) return;
      setPending(false);
      setLoadError("Permintaan belum bisa dimuat.");
    }
    void (async () => {
      let response = await selectRequests(true);
      if (response.error && (response.error.code === "42703" || response.error.code === "PGRST204")) {
        response = await selectRequests(false);
      }
      return response;
    })().then(({ data, error, count }) => {
        if (controller.signal.aborted) return;
        if (error) return showLoadError();
        const rows = (data ?? []) as unknown as IncomingRequest[];
        setRequests(rows.map((request) => ({ ...request, final_file: request.final_file ?? null })));
        setTotal(count ?? 0);
        setPending(false);
      }, showLoadError);
    return () => controller.abort();
  }, [profile, page, attempt, query]);

  function loadPage(next: number, term = query) {
    setPending(true);
    setLoadError("");
    setExpanded("");
    setPage(next);
    setQuery(term.trim());
    setAttempt((value) => value + 1);
  }

  if (loading) return <Screen><Text>Memeriksa akses tim…</Text></Screen>;
  if (!profile) return <Redirect href="/team/login" />;

  return (
    <Screen>
      <View className="mx-auto w-full max-w-2xl gap-4">
        <Pressable accessibilityRole="button" className="min-h-11 justify-center self-start"
          onPress={() => router.dismissTo(TEAM_ROLES[profile.role].home)}>
          <Text className="text-sm font-medium text-muted">‹ Kembali ke ruang kerja</Text>
        </Pressable>
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink">Permintaan desain masuk</Text>
        <View className="gap-2">
          <TextInput
            accessibilityLabel="Cari permintaan"
            className="h-12 rounded-xl border border-control bg-surface px-4 text-sm text-ink"
            placeholder="Cari judul, pemohon, unit, atau jenis desain"
            placeholderTextColor={colors.muted}
            value={search}
            maxLength={100}
            onChangeText={setSearch}
            onSubmitEditing={() => loadPage(0, search)}
            returnKeyType="search"
          />
          <View className="flex-row flex-wrap gap-2">
            <AppButton onPress={() => loadPage(0, search)}>Cari</AppButton>
            {search || query ? (
              <AppButton variant="secondary" onPress={() => {
                setSearch("");
                loadPage(0, "");
              }}>Reset pencarian</AppButton>
            ) : null}
            <AppButton variant="secondary" onPress={() => loadPage(0)} disabled={pending}>Muat ulang</AppButton>
          </View>
        </View>

        {pending ? <Text className="text-sm text-muted">Memuat permintaan…</Text> : null}
        {loadError ? (
          <View className="gap-2">
            <Text accessibilityRole="alert" className="text-sm text-danger">{loadError}</Text>
            <AppButton variant="secondary" onPress={() => loadPage(page)}>Coba lagi</AppButton>
          </View>
        ) : null}
        {!pending && !loadError ? (
          <View className="gap-3">
            <Text className="text-sm font-semibold text-muted">
              {query ? total + " hasil pencarian" : total + " permintaan"}
            </Text>
            {requests.length === 0 ? (
              <Text className="text-sm text-muted">{query ? "Tidak ada permintaan yang cocok." : "Belum ada permintaan."}</Text>
            ) : null}
            {requests.map((request) => (
              <View key={request.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={(expanded === request.id ? "Tutup detail " : "Lihat detail ") + request.title}
                  accessibilityState={{ expanded: expanded === request.id }}
                  className="gap-2 px-4 py-4 active:bg-soft"
                  onPress={() => setExpanded(expanded === request.id ? "" : request.id)}
                >
                  <Text className="text-base font-bold text-ink">{request.title}</Text>
                  <Text className="text-sm text-muted">{request.design_type}</Text>
                  <Text className="text-sm text-ink">{request.requester_name} · {request.unit}</Text>
                  <Text className="text-xs text-muted">
                    Dibutuhkan {formatRequestDate(request.needed_on)} · {request.attachments.length} lampiran
                  </Text>
                  <Text className="text-xs font-semibold text-ink">{request.final_file ? "Desain sudah dikirim ke pemohon" : request.review_state === "submitted" ? "Menunggu pemeriksaan admin" : request.review_state === "revision" ? "Perlu revisi" : "Belum ada hasil desain"}</Text>
                  <Text className="text-sm font-semibold text-ink">{expanded === request.id ? "Tutup detail" : "Lihat detail"}</Text>
                </Pressable>
                {expanded === request.id ? <IncomingRequestDetails request={request} role={profile.role} onDelivered={() => { setPending(true); setAttempt((value) => value + 1); }} /> : null}
              </View>
            ))}
            {page > 0 || (page + 1) * pageSize < total ? (
              <View className="flex-row flex-wrap gap-2">
                {page > 0 ? <AppButton variant="secondary" onPress={() => loadPage(page - 1)}>Halaman sebelumnya</AppButton> : null}
                {(page + 1) * pageSize < total ? <AppButton variant="secondary" onPress={() => loadPage(page + 1)}>Halaman berikutnya</AppButton> : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
