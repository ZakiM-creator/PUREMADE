import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Linking, Platform, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import {
  deleteReferenceLink, externalUrl, finalDesignUrl, loadLinkTargets, loadReferences,
  saveReferenceLink, type LinkFields, type LinkTarget, type ReferenceLink,
} from "@/src/lib/team-references";
import type { TeamProfile } from "@/src/lib/useTeamSession";

type ReferenceData = Awaited<ReturnType<typeof loadReferences>>;
const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const matches = (term: string, ...parts: (string | null | undefined)[]) =>
  parts.some((part) => part?.toLocaleLowerCase("id-ID").includes(term));

export function ReferenceArchive({ profile, term, expanded, onToggle }: {
  profile: TeamProfile;
  term: string;
  expanded: string;
  onToggle: (id: string) => void;
}) {
  const [data, setData] = useState<ReferenceData>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState("");
  const [form, setForm] = useState<ReferenceLink | "new">();
  const [confirmDelete, setConfirmDelete] = useState("");
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void loadReferences().then(
      (result) => { if (active) setData(result); },
      () => { if (active) setLoadFailed(true); },
    );
    return () => { active = false; };
  }, [attempt]);

  const links = data?.links ?? [];
  const designs = data?.designs ?? [];
  const sourcesByDesign = useMemo(() => {
    const grouped = new Map<string, ReferenceLink[]>();
    for (const link of data?.links ?? []) {
      if (!link.request_id) continue;
      const group = grouped.get(link.request_id) ?? [];
      group.push(link);
      grouped.set(link.request_id, group);
    }
    return grouped;
  }, [data?.links]);
  const visibleDesigns = matches(term, "arsip desain")
    ? designs
    : designs.filter((design) => matches(term, design.title, design.design_type, design.designer, design.final_file.name) ||
      sourcesByDesign.get(design.id)?.some((link) => matches(term, link.name, link.category, link.owner_name, link.url)));
  const visibleLinks = matches(term, "tautan desain")
    ? links
    : links.filter((link) => matches(term, link.name, link.category, link.owner_name, link.description, link.url));

  async function run(action: () => Promise<void>, message: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      await action();
    } catch {
      setActionError(message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function openLink(link: ReferenceLink) {
    void run(async () => {
      const url = externalUrl(link.url);
      if (!url) throw new Error("URL tidak valid.");
      await Linking.openURL(url);
    }, "Tautan belum bisa dibuka. Periksa alamat dan akses di layanan asal.");
  }

  function toggle(id: string) {
    if (busyRef.current) return;
    setActionError("");
    setConfirmDelete("");
    onToggle(id);
  }

  const status = loadFailed ? (
    <>
      <Text accessibilityRole="alert" className="text-sm text-danger">Data arsip belum bisa dimuat.</Text>
      <AppButton variant="secondary" onPress={() => { setLoadFailed(false); setAttempt(attempt + 1); }}>
        Coba lagi
      </AppButton>
    </>
  ) : <Text accessibilityLiveRegion="polite" className="text-sm text-muted">Memuat arsip…</Text>;

  return (
    <View className="gap-3 border-t border-line pt-5">
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-xl font-bold text-ink">Arsip</Text>
        <Text className="text-sm leading-5 text-muted">Tempat untuk hasil dan tautan kerja tim.</Text>
      </View>
      <ArchiveCard title="Arsip desain" description="Temukan hasil desain yang sudah disetujui."
        open={expanded === "archive"} onToggle={() => toggle("archive")}>
        {!data ? status : visibleDesigns.length === 0 ? (
          <Text className="text-sm text-muted">
            {term ? "Tidak ada desain yang cocok." : "Belum ada desain yang disetujui."}
          </Text>
        ) : visibleDesigns.map((design) => {
          const sources = sourcesByDesign.get(design.id) ?? [];
          const date = design.approved_at ?? design.submitted_at;
          return (
            <View key={design.id} className="gap-2 rounded-xl border border-line p-4">
              <Text className="text-base font-bold text-ink">{design.title}</Text>
              <Text className="text-sm text-muted">{design.design_type} · {design.designer ?? "Pembuat belum tercatat"}</Text>
              <Text className="text-sm text-muted">
                {date ? `${design.approved_at ? "Disetujui" : "Dikumpulkan"} ${dateFormat.format(new Date(date))}` : "Tanggal arsip belum tercatat"}
              </Text>
              <AppButton variant="secondary" disabled={busy} onPress={() => void run(async () => {
                const url = await finalDesignUrl(design.final_file);
                if (Platform.OS === "web") window.location.assign(url);
                else await Linking.openURL(url);
              }, "Berkas final belum bisa dibuka. Coba lagi.")}>
                Buka final · {design.final_file.name}
              </AppButton>
              {sources.length === 0 ? <Text className="text-sm text-muted">Belum ada tautan sumber.</Text> :
                sources.map((link) => <AppButton key={link.id} variant="plain" disabled={busy} onPress={() => openLink(link)}>
                  Sumber · {link.name}
                </AppButton>)}
            </View>
          );
        })}
      </ArchiveCard>
      <ArchiveCard title="Tautan desain" description="Akses tautan Canva, Drive, dan sumber kerja tim."
        open={expanded === "links"} keepMounted={Boolean(form)} onToggle={() => toggle("links")}>
        {!data ? status : (
          <>
            {form ? (
              <LinkForm key={form === "new" ? form : form.id} link={form === "new" ? undefined : form}
                owner={profile.display_name} onCancel={() => setForm(undefined)} onSave={(saved) => {
                  setData((current) => current && {
                    ...current,
                    links: form === "new" ? [saved, ...current.links] :
                      current.links.map((link) => link.id === saved.id ? saved : link),
                  });
                  setForm(undefined);
                }} />
            ) : <AppButton disabled={busy} onPress={() => setForm("new")}>Tambah tautan</AppButton>}
            {visibleLinks.length === 0 ? (
              <Text className="text-sm text-muted">{term ? "Tidak ada tautan yang cocok." : "Belum ada tautan desain."}</Text>
            ) : visibleLinks.map((link) => (
              <View key={link.id} className="gap-2 rounded-xl border border-line p-4">
                <Text className="text-base font-bold text-ink">{link.name}</Text>
                <Text className="text-sm text-muted">{link.category} · Pemilik {link.owner_name}</Text>
                {link.description ? <Text className="text-sm leading-5 text-ink">{link.description}</Text> : null}
                {link.request_id || link.asset_id ? <Text className="text-sm text-muted">
                  {link.request_id ? designs.find((design) => design.id === link.request_id)?.title ?? "Terhubung ke tugas" : null}
                  {link.request_id && link.asset_id ? " · " : null}
                  {link.asset_id ? "Terhubung ke aset" : null}
                </Text> : null}
                <AppButton variant="secondary" disabled={busy} onPress={() => openLink(link)}>Buka tautan</AppButton>
                {!form && (profile.role === "admin" || link.created_by === data.userId) ? (
                  confirmDelete === link.id ? (
                    <>
                      <Text className="text-sm text-ink">Hapus tautan {link.name} dari referensi tim?</Text>
                      <AppButton variant="danger" disabled={busy} onPress={() => void run(async () => {
                        await deleteReferenceLink(link.id);
                        setData((current) => current && { ...current, links: current.links.filter(({ id }) => id !== link.id) });
                        setConfirmDelete("");
                      }, "Tautan belum bisa dihapus. Coba lagi.")}>Ya, hapus</AppButton>
                      <AppButton variant="plain" disabled={busy} onPress={() => setConfirmDelete("")}>Batal</AppButton>
                    </>
                  ) : (
                    <View className="flex-row flex-wrap gap-2">
                      <AppButton variant="plain" disabled={busy} onPress={() => setForm(link)}>Ubah</AppButton>
                      <AppButton variant="plain" disabled={busy} onPress={() => setConfirmDelete(link.id)}>Hapus</AppButton>
                    </View>
                  )
                ) : null}
              </View>
            ))}
          </>
        )}
      </ArchiveCard>
      {actionError ? <Text accessibilityRole="alert" className="text-sm text-danger">{actionError}</Text> : null}
    </View>
  );
}

function ArchiveCard({ title, description, open, keepMounted = false, onToggle, children }: {
  title: string;
  description: string;
  open: boolean;
  keepMounted?: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`${open ? "Tutup" : "Buka"} ${title}`} onPress={onToggle} className="gap-2 p-5 active:bg-canvas">
        <View className="flex-row items-center gap-3">
          <Text className="flex-1 text-lg font-semibold text-ink">{title}</Text>
          <Text className="text-lg text-muted">{open ? "−" : "+"}</Text>
        </View>
        <Text className="text-sm leading-6 text-muted">{description}</Text>
      </Pressable>
      {open || keepMounted ? (
        <View className={open ? "gap-3 border-t border-line p-5" : "hidden"}>{children}</View>
      ) : null}
    </View>
  );
}

function LinkForm({ link, owner, onCancel, onSave }: {
  link?: ReferenceLink;
  owner: string;
  onCancel: () => void;
  onSave: (saved: ReferenceLink) => void;
}) {
  const [fields, setFields] = useState<LinkFields>({
    name: link?.name ?? "", category: link?.category ?? "", description: link?.description ?? "",
    owner_name: link?.owner_name ?? owner, url: link?.url ?? "",
    request_id: link?.request_id ?? null, asset_id: link?.asset_id ?? null,
  });
  const [targets, setTargets] = useState<Awaited<ReturnType<typeof loadLinkTargets>>>();
  const [targetError, setTargetError] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const change = <K extends keyof LinkFields>(key: K, value: LinkFields[K]) =>
    setFields((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    let active = true;
    void loadLinkTargets().then(
      (result) => { if (active) setTargets(result); },
      () => { if (active) setTargetError(true); },
    );
    return () => { active = false; };
  }, []);

  async function submit() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      onSave(await saveReferenceLink(fields, link?.id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Tautan belum bisa disimpan.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <View className="gap-3 rounded-xl border border-line p-4">
      <Text accessibilityRole="header" className="text-base font-bold text-ink">{link ? "Ubah tautan" : "Tambah tautan"}</Text>
      <Field label="Nama tautan" value={fields.name} onChangeText={(value) => change("name", value)} maxLength={160} editable={!saving} />
      <Field label="Alamat tautan" value={fields.url} onChangeText={(value) => change("url", value)} maxLength={2048} editable={!saving} autoCapitalize="none" keyboardType="url" placeholder="https://" />
      <Field label="Kategori" value={fields.category} onChangeText={(value) => change("category", value)} maxLength={80} editable={!saving} />
      <Field label="Pemilik tautan" value={fields.owner_name} onChangeText={(value) => change("owner_name", value)} maxLength={120} editable={!saving} />
      <Field label="Keterangan (opsional)" value={fields.description} onChangeText={(value) => change("description", value)} maxLength={1000} editable={!saving} multiline />
      {targets ? (
        <>
          <TargetPicker label="Tugas atau arsip" options={targets.requests} selected={fields.request_id} onSelect={(id) => change("request_id", id)} disabled={saving} />
          <TargetPicker label="Aset" options={targets.assets} selected={fields.asset_id} onSelect={(id) => change("asset_id", id)} disabled={saving} />
        </>
      ) : <Text className="text-sm text-muted">{targetError ? "Daftar hubungan belum bisa dimuat." : "Memuat tugas dan aset…"}</Text>}
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
      <AppButton disabled={saving} onPress={() => void submit()}>{saving ? "Menyimpan…" : "Simpan tautan"}</AppButton>
      <AppButton disabled={saving} variant="plain" onPress={onCancel}>Batal</AppButton>
    </View>
  );
}

function TargetPicker({ label, options, selected, onSelect, disabled }: {
  label: string;
  options: LinkTarget[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  disabled: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = options.filter((option) => matches(query.trim().toLocaleLowerCase("id-ID"), option.label));
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label} (opsional)</Text>
      <AppButton variant="secondary" disabled={disabled} onPress={() => setExpanded(!expanded)}>
        {expanded ? "Tutup pilihan" : selected ? options.find(({ id }) => id === selected)?.label ?? "Pilihan tersimpan" : `Pilih ${label.toLowerCase()}`}
      </AppButton>
      {expanded ? (
        <>
          <Field label={`Cari ${label.toLowerCase()}`} value={query} onChangeText={setQuery} editable={!disabled} />
          <AppButton variant="plain" disabled={disabled} onPress={() => { onSelect(null); setExpanded(false); }}>Tanpa hubungan</AppButton>
          {filtered.slice(0, 8).map(({ id, label: name }) => (
            <AppButton key={id} variant="plain" disabled={disabled} onPress={() => { onSelect(id); setExpanded(false); }}>{name}</AppButton>
          ))}
          {filtered.length === 0 ? <Text className="text-sm text-muted">Tidak ada pilihan yang cocok.</Text> : null}
          {filtered.length > 8 ? <Text className="text-sm text-muted">Persempit pencarian untuk melihat pilihan lainnya.</Text> : null}
        </>
      ) : null}
    </View>
  );
}
