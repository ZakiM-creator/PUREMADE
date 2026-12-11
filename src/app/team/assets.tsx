import { randomUUID } from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import { useEffect, useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, Text, TextInput, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { TeamPage } from "@/components/TeamPage";
import { attachmentTypes, copyPickedFileToCache } from "@/src/lib/design-request";
import {
  assetCategories, changeTeamAsset, getTeamAssetFileUrl, listAssetVersions, listTeamAssets,
  uploadTeamAsset, type AssetCategory, type AssetFields, type AssetVersion, type TeamAsset,
} from "@/src/lib/team-assets";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const actionLabels = { import: "Impor aset lama", create: "Tambah", update: "Ubah", delete: "Hapus", restore: "Pulihkan", revert: "Pulihkan versi" };

type Confirmation = { asset: TeamAsset; action: "delete" | "restore" | "revert"; version?: number };

export default function AssetsScreen() {
  return (
    <TeamPage title="Pustaka aset" active="Aset">
      {(profile) => <AssetLibrary isAdmin={profile.role === "admin"} />}
    </TeamPage>
  );
}

function AssetLibrary({ isAdmin }: { isAdmin: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AssetCategory | "">("");
  const [trash, setTrash] = useState(false);
  const [assets, setAssets] = useState<TeamAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<TeamAsset | "new" | null>(null);
  const [history, setHistory] = useState("");
  const [expanded, setExpanded] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [busy, setBusy] = useState(false);
  const signing = useRef(false);

  useEffect(() => {
    let active = true;
    void listTeamAssets(trash).then((items) => {
      if (active) setAssets(items);
    }, () => {
      if (active) setListError("Pustaka aset belum bisa dimuat.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refresh, trash]);

  function reload() {
    setLoading(true);
    setListError("");
    setConfirmation(null);
    setRefresh((value) => value + 1);
  }

  function showTrash(next: boolean) {
    setTrash(next);
    setEditing(null);
    setHistory("");
    setExpanded("");
    setConfirmation(null);
    setMessage("");
    setActionError("");
    reload();
  }

  async function confirmChange() {
    if (!confirmation || signing.current) return;
    signing.current = true;
    setBusy(true);
    setActionError("");
    const { asset, action, version } = confirmation;
    try {
      await changeTeamAsset(action, asset.id, asset.version, undefined, version);
      setMessage(action === "delete" ? "Aset dipindahkan ke tempat sampah." : "Aset berhasil dipulihkan.");
      setConfirmation(null);
      setHistory("");
      reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Aksi belum berhasil.");
    } finally {
      setBusy(false);
      signing.current = false;
    }
  }

  const visible = assets.filter((asset) =>
    (!category || asset.category === category) && asset.name.toLowerCase().includes(query.trim().toLowerCase()));

  if (editing) {
    return <AssetEditor asset={editing === "new" ? null : editing} onClose={() => {
      setEditing(null);
      reload();
    }}
      onSaved={() => {
        setMessage(editing === "new" ? "Aset ditambahkan." : "Perubahan aset disimpan.");
        setEditing(null);
        setHistory("");
        reload();
      }} />;
  }

  return (
    <View className="mx-auto w-full max-w-2xl gap-4">
      {isAdmin ? (
        <AppButton variant="secondary" disabled={busy} onPress={() => showTrash(!trash)}>
          {trash ? "Kembali ke pustaka aktif" : "Tempat sampah"}
        </AppButton>
      ) : null}
      {trash ? <Text className="text-sm text-muted">Admin dapat memulihkan aset selama 30 hari sejak dihapus.</Text> : null}
      <TextInput accessibilityLabel="Cari aset" value={query} onChangeText={setQuery}
        className="h-12 rounded-xl border border-control bg-surface px-4 text-sm text-ink" placeholder="Cari nama aset" />
      <CategoryPicker value={category} onChange={setCategory} showAll />
      <View className="flex-row flex-wrap gap-2">
        {!trash ? <AppButton onPress={() => setEditing("new")} disabled={busy}>Tambah aset</AppButton> : null}
        <AppButton variant="secondary" onPress={reload} disabled={loading || busy}>Muat ulang</AppButton>
      </View>
      {message ? <Text accessibilityRole="alert" className="rounded-lg bg-success-soft p-3 text-sm text-success">{message}</Text> : null}
      {loading ? <Text className="text-sm text-muted">Memuat pustaka…</Text> : null}
      {listError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">{listError}</Text>
      ) : null}
      {!loading && !listError && visible.length === 0 ? (
        <Text className="text-sm text-muted">{assets.length ? "Tidak ada aset yang cocok." : trash ? "Tempat sampah kosong." : "Belum ada aset."}</Text>
      ) : null}
      {!loading && !listError && visible.length > 0 ? (
        <Text className="text-sm font-semibold text-muted">{visible.length} aset</Text>
      ) : null}
      {!loading && !listError && visible.map((asset) => (
        <View key={asset.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === asset.id }}
            accessibilityLabel={(expanded === asset.id ? "Tutup detail " : "Lihat detail ") + asset.name}
            className="gap-2 p-4 active:bg-soft" disabled={busy} onPress={() => {
              setExpanded(expanded === asset.id ? "" : asset.id);
              setHistory("");
              setConfirmation(null);
              setActionError("");
            }}>
            <Text accessibilityRole="header" className="text-base font-bold text-ink">{asset.name}</Text>
            <Text className="text-sm text-muted">{asset.category} · Versi {asset.version}</Text>
            <Text className="text-xs text-muted">{asset.deleted_at ? "Dihapus" : "Diperbarui"} {date.format(new Date(asset.updated_at))}</Text>
            <Text className="text-sm font-semibold text-ink">{expanded === asset.id ? "Tutup detail" : "Lihat detail"}</Text>
          </Pressable>
          {expanded === asset.id ? <View className="gap-4 border-t border-line p-4">
            <Text accessibilityRole="header" className="text-base font-bold text-ink">Informasi aset</Text>
            <AssetValue label="Keterangan" value={asset.description} />
            <AssetValue label="Sumber atau ketentuan penggunaan" value={asset.usage_terms} />
            <AssetSourceLink terms={asset.usage_terms} />
            <AssetValue label="Pembuat" value={(asset.created_by_name ?? "Tidak tercatat") + " · " + date.format(new Date(asset.created_at))} />
            <AssetValue label={asset.deleted_at ? "Dihapus oleh" : "Pengubah terakhir"}
              value={(asset.updated_by_name ?? "Tidak tercatat") + " · " + date.format(new Date(asset.updated_at))} />
            <View className="gap-3 border-t border-line pt-4">
              <Text accessibilityRole="header" className="text-base font-bold text-ink">Berkas aset</Text>
              {asset.file_path && asset.file_name ? <>
                <AssetValue label="Nama berkas" value={asset.file_name} />
                {/\.(jpe?g|png)$/i.test(asset.file_path) ? <AssetPreview key={asset.file_path} asset={asset} /> : null}
                <AssetDownload asset={asset} />
              </> : <Text className="text-sm text-muted">Aset ini tidak memiliki berkas.</Text>}
            </View>
            <View className="flex-row flex-wrap gap-2">
              <AppButton variant="secondary" disabled={busy} onPress={() => setHistory(history === asset.id ? "" : asset.id)}>
                {history === asset.id ? "Tutup riwayat" : "Riwayat versi"}
              </AppButton>
              {trash ? (
                <AppButton variant="secondary" disabled={busy} onPress={() => { setActionError(""); setConfirmation({ asset, action: "restore" }); }}>
                  Pulihkan
                </AppButton>
              ) : (
                <>
                  <AppButton variant="secondary" disabled={busy} onPress={() => setEditing(asset)}>Ubah</AppButton>
                  <AppButton variant="danger" disabled={busy} onPress={() => { setActionError(""); setConfirmation({ asset, action: "delete" }); }}>
                    Hapus
                  </AppButton>
                </>
              )}
            </View>
            {history === asset.id ? <AssetHistory asset={asset} canRevert={isAdmin && !trash} busy={busy}
              onRevert={(version) => { setActionError(""); setConfirmation({ asset, action: "revert", version }); }} /> : null}
            {confirmation?.asset.id === asset.id ? (
              <View className="gap-2 rounded-xl bg-soft p-3">
                <Text className="text-sm font-semibold text-ink">
                  {confirmation.action === "delete" ? "Pindahkan aset ke tempat sampah?" :
                    confirmation.action === "restore" ? "Pulihkan aset ini?" : `Pulihkan versi ${confirmation.version} sebagai versi baru?`}
                </Text>
                {actionError ? <Text accessibilityRole="alert" className="text-sm text-danger">{actionError}</Text> : null}
                <View className="flex-row flex-wrap gap-2">
                  <AppButton variant="secondary" disabled={busy} onPress={() => setConfirmation(null)}>Batal</AppButton>
                  <AppButton variant={confirmation.action === "delete" ? "danger" : "primary"} disabled={busy} onPress={confirmChange}>
                    {busy ? "Memproses…" : confirmation.action === "delete" ? "Pindahkan ke sampah" : "Konfirmasi pemulihan"}
                  </AppButton>
                </View>
              </View>
            ) : null}
          </View> : null}
        </View>
      ))}
    </View>
  );
}

function CategoryPicker({ value, onChange, showAll }: {
  value: AssetCategory | ""; onChange: (category: AssetCategory | "") => void; showAll?: boolean;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {(showAll ? ["", ...assetCategories] as const : assetCategories).map((entry) => (
          <Pressable key={entry} accessibilityRole="button" accessibilityState={{ selected: value === entry }}
            className={`min-h-11 justify-center rounded-full border px-3 ${value === entry ? "border-brand bg-brand" : "border-line bg-surface"}`}
            onPress={() => onChange(entry)}>
            <Text className={`text-xs ${value === entry ? "text-on-solid" : "text-ink"}`}>{entry || "Semua aset"}</Text>
          </Pressable>
      ))}
    </View>
  );
}

function AssetValue({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-1">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <Text selectable className="text-sm text-ink">{value || "—"}</Text>
    </View>
  );
}

function AssetEditor({ asset, onClose, onSaved }: { asset: TeamAsset | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(asset?.name ?? "");
  const [category, setCategory] = useState<AssetCategory>(asset?.category ?? "Logo");
  const [description, setDescription] = useState(asset?.description ?? "");
  const [terms, setTerms] = useState(asset?.usage_terms ?? "");
  const [file, setFile] = useState<{ asset: DocumentPicker.DocumentPickerAsset; uploadId: string } | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const creationId = useRef("");
  const handling = useRef(false);
  const fileName = file?.asset.name ?? (!removeFile ? asset?.file_name : null);

  async function chooseFile() {
    if (handling.current) return;
    handling.current = true;
    setBusy(true);
    setError("");
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: attachmentTypes, copyToCacheDirectory: copyPickedFileToCache, base64: false });
      if (!picked.canceled) {
        setFile({ asset: picked.assets[0], uploadId: randomUUID() });
        setRemoveFile(false);
      }
    } catch {
      setError("Berkas belum bisa dipilih.");
    } finally {
      handling.current = false;
      setBusy(false);
    }
  }

  async function save() {
    if (handling.current) return;
    if (!name.trim()) return setError("Isi nama aset terlebih dahulu.");
    handling.current = true;
    setBusy(true);
    setError("");
    try {
      const attachment = file ? await uploadTeamAsset(file.asset, file.uploadId)
        : { file_path: removeFile ? null : asset?.file_path ?? null, file_name: removeFile ? null : asset?.file_name ?? null };
      creationId.current ||= randomUUID();
      await changeTeamAsset(asset ? "update" : "create", asset?.id ?? creationId.current, asset?.version, {
        name: name.trim(), category, description: description.trim(), usage_terms: terms.trim(), ...attachment,
      });
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Aset belum bisa disimpan.");
    } finally {
      handling.current = false;
      setBusy(false);
    }
  }

  return (
    <View className="gap-4 rounded-xl border border-line bg-surface p-4">
      <Text accessibilityRole="header" className="text-lg font-bold text-ink">{asset ? "Ubah aset" : "Tambah aset"}</Text>
      <Field label="Nama aset" value={name} onChangeText={setName} maxLength={200} editable={!busy} />
      <Text className="text-sm font-medium text-ink">Kategori</Text>
      <CategoryPicker value={category} onChange={(value) => { if (!busy && value) setCategory(value); }} />
      <Field label="Keterangan" value={description} onChangeText={setDescription} maxLength={2000} multiline editable={!busy} />
      <Field label="Sumber atau ketentuan penggunaan" value={terms} onChangeText={setTerms} maxLength={2000} multiline editable={!busy} />
      {fileName ? <AssetValue label="Berkas lampiran" value={fileName} /> : null}
      <AppButton variant="secondary" onPress={chooseFile} disabled={busy}>{fileName ? "Ganti berkas" : "Pilih berkas (opsional)"}</AppButton>
      {fileName ? <AppButton variant="plain" disabled={busy} onPress={() => { setFile(null); setRemoveFile(true); }}>Lepas berkas</AppButton> : null}
      <Text className="text-xs text-muted">JPG, PNG, atau PDF. Maksimal 10 MB.</Text>
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
      <AppButton onPress={save} disabled={busy}>{busy ? "Memproses…" : "Simpan aset"}</AppButton>
      <AppButton variant="secondary" onPress={onClose} disabled={busy}>Batal</AppButton>
    </View>
  );
}

function AssetSourceLink({ terms }: { terms: string }) {
  const [error, setError] = useState(false);
  const raw = terms.match(/https?:\/\/[^\s<>"']+/i)?.[0];
  let url: URL | undefined;
  try {
    if (raw) url = new URL(raw);
  } catch {
    return null;
  }
  if (!url || !["http:", "https:"].includes(url.protocol)) return null;
  const href = url.href;
  return (
    <View className="gap-2">
      <AppButton variant="secondary" onPress={() => {
        setError(false);
        void Linking.openURL(href).catch(() => setError(true));
      }}>Buka tautan sumber</AppButton>
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">Tautan belum bisa dibuka.</Text> : null}
    </View>
  );
}

function AssetPreview({ asset }: { asset: TeamAsset }) {
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void getTeamAssetFileUrl(asset, "preview").then((url) => {
      if (active) setPreview(url);
    }, () => {
      if (active) setStatus("error");
    });
    return () => { active = false; };
  }, [asset, attempt]);

  if (status === "error") {
    return (
      <View className="gap-2">
        <Text className="text-sm text-muted">Preview belum bisa ditampilkan.</Text>
        <AppButton variant="secondary" onPress={() => {
          setPreview("");
          setStatus("loading");
          setAttempt((value) => value + 1);
        }}>Muat ulang preview</AppButton>
      </View>
    );
  }
  return (
    <View className="gap-2">
      {status === "loading" ? <Text className="text-sm text-muted">Memuat gambar…</Text> : null}
      {preview ? <Image accessibilityLabel={"Preview " + asset.file_name} accessible
        className="h-48 w-full rounded-xl bg-soft" resizeMode="contain" source={{ uri: preview }}
        onLoad={() => setStatus("ready")} onError={() => setStatus("error")} /> : null}
    </View>
  );
}

function AssetDownload({ asset }: { asset: AssetFields }) {
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  async function download() {
    setOpening(true);
    setError("");
    try {
      const url = await getTeamAssetFileUrl(asset);
      if (Platform.OS === "web") window.location.assign(url);
      else await Linking.openURL(url);
    } catch {
      setError("Berkas belum bisa diunduh.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <View className="gap-2">
      <AppButton variant="secondary" onPress={download} disabled={opening}>{opening ? "Menyiapkan unduhan…" : "Unduh " + asset.file_name}</AppButton>
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}

const historyFields = [
  ["name", "Nama"], ["category", "Kategori"], ["description", "Keterangan"],
  ["usage_terms", "Sumber atau ketentuan penggunaan"], ["file_name", "Berkas"],
] as const;

function AssetHistory({ asset, canRevert, busy, onRevert }: { asset: TeamAsset; canRevert: boolean; busy: boolean; onRevert: (version: number) => void }) {
  const [versions, setVersions] = useState<AssetVersion[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void listAssetVersions(asset.id).then((items) => {
      if (active) setVersions(items);
    }, () => {
      if (active) setError("Riwayat belum bisa dimuat.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [asset.id, asset.version]);

  return (
    <View className="gap-3 border-t border-line pt-3">
      {loading ? <Text className="text-sm text-muted">Memuat riwayat…</Text> : null}
      {error ? <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text> : null}
      {versions.map((entry) => (
        <View key={entry.version} className="gap-2 rounded-xl bg-soft p-3">
          <Text className="text-sm font-bold text-ink">Versi {entry.version} · {actionLabels[entry.action]}</Text>
          <Text className="text-xs text-muted">{entry.actor_name ?? "Tidak tercatat"} · {date.format(new Date(entry.changed_at))}</Text>
          {historyFields.filter(([field]) => !entry.before_data ||
            entry.before_data[field] !== entry.after_data[field] ||
            (field === "file_name" && entry.before_data.file_path !== entry.after_data.file_path)).map(([field, label]) => (
              <View key={field} className="gap-1">
                <Text className="text-xs font-semibold text-muted">{label}</Text>
                {entry.before_data ? <Text selectable className="text-xs text-muted">Sebelum: {entry.before_data[field] || "—"}</Text> : null}
                <Text selectable className="text-sm text-ink">Sesudah: {entry.after_data[field] || "—"}</Text>
              </View>
          ))}
          {entry.before_data && Boolean(entry.before_data.deleted_at) !== Boolean(entry.after_data.deleted_at) ? (
            <AssetValue label="Status" value={
              entry.after_data.deleted_at ? "Aktif → Tempat sampah" : "Tempat sampah → Aktif"
            } />
          ) : null}
          {entry.after_data.file_path ? <AssetDownload asset={entry.after_data} /> : null}
          {canRevert && entry.version < asset.version && !entry.after_data.deleted_at ? (
            <AppButton variant="secondary" disabled={busy} onPress={() => onRevert(entry.version)}>Pulihkan versi {entry.version}</AppButton>
          ) : null}
        </View>
      ))}
    </View>
  );
}
