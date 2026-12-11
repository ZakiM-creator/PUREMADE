import * as Clipboard from "expo-clipboard";
import { getRandomBytesAsync, randomUUID } from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { attachmentTypes, copyPickedFileToCache, prepareAttachments, sendDesignRequest, type Attachment } from "@/src/lib/design-request";
import { DESIGN_TYPES, type DesignType } from "@/src/lib/design-types";
import { goBackOrHome } from "@/src/lib/navigation";

export default function RequestScreen() {
  const [step, setStep] = useState<1 | 2>(1);
  const [showDesignTypes, setShowDesignTypes] = useState(false);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [requesterName, setRequesterName] = useState("");
  const [contact, setContact] = useState("");
  const [unit, setUnit] = useState("");
  const [designType, setDesignType] = useState<DesignType | "">("");
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [brief, setBrief] = useState("");
  const [materialLink, setMaterialLink] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [picking, setPicking] = useState(false);
  const [sending, setSending] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [receipt, setReceipt] = useState<{ id: string; accessCode: string } | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const submission = useRef<{ id: string; accessCode: string } | null>(null);
  const busy = useRef(false);

  const dateFormatValid = /^\d{1,2}$/.test(day) && /^\d{1,2}$/.test(month) && /^\d{4}$/.test(year);
  const date = dateFormatValid ? new Date(Number(year), Number(month) - 1, Number(day)) : null;
  const dateValid = date !== null && date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 && date.getDate() === Number(day);
  const isPastDate = () => {
    if (!dateValid || !date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date.getTime() < today.getTime();
  };
  const errors = validationAttempted ? {
    requesterName: requesterName.trim() ? "" : "Nama pemohon wajib diisi.",
    contact: !contact.trim() ? "Kontak wajib diisi." : /^08\d*$/.test(contact) ? "" : "Nomor kontak harus diawali 08 dan hanya berisi angka.",
    unit: unit.trim() ? "" : "Unit atau organisasi wajib diisi.",
    designType: designType ? "" : "Pilih jenis desain.",
    title: title.trim() ? "" : "Judul permintaan wajib diisi.",
    day: day ? "" : "Wajib diisi.",
    month: month ? "" : "Wajib diisi.",
    year: year ? (/^\d{4}$/.test(year) ? "" : "Isi 4 digit.") : "Wajib diisi.",
    date: dateFormatValid && !dateValid ? "Tanggal kebutuhan tidak sesuai kalender." :
      isPastDate() ? "Tanggal kebutuhan tidak boleh sebelum hari ini." : "",
  } : null;

  function fillDemoData() {
    const neededDate = new Date();
    neededDate.setDate(neededDate.getDate() + 14);
    setRequesterName("Nadia Putri (Demo)");
    setContact("081234567890");
    setUnit("Himpunan Mahasiswa Informatika");
    setDesignType("Poster atau pamflet kegiatan");
    setTitle("Poster Seminar Teknologi dan Kreativitas (Demo)");
    setDay(String(neededDate.getDate()).padStart(2, "0"));
    setMonth(String(neededDate.getMonth() + 1).padStart(2, "0"));
    setYear(String(neededDate.getFullYear()));
    setBrief("Buat poster seminar Teknologi dan Kreativitas untuk mahasiswa. Cantumkan nama kegiatan, waktu dan tempat acara, serta informasi pendaftaran. Gunakan gaya modern dengan warna biru dan putih. Data ini hanya untuk demo.");
    setValidationAttempted(false);
    setSubmissionError("");
  }

  function continueToMaterials() {
    setValidationAttempted(true);
    if (!requesterName.trim() || !/^08\d*$/.test(contact) || !unit.trim() || !designType || !title.trim() || !dateValid || isPastDate()) return;
    setStep(2);
  }

  async function pickAttachments() {
    if (busy.current) return;
    busy.current = true;
    setPicking(true);
    setAttachmentError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: attachmentTypes,
        multiple: true,
        copyToCacheDirectory: copyPickedFileToCache,
        base64: false,
      });
      if (!result.canceled) setAttachments(prepareAttachments(attachments, result.assets));
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : "Berkas belum bisa dipilih.");
    } finally {
      busy.current = false;
      setPicking(false);
    }
  }

  async function submitRequest() {
    if (busy.current) return;
    if (isPastDate()) {
      setValidationAttempted(true);
      setStep(1);
      return;
    }
    if (!brief.trim()) {
      setSubmissionError("Jelaskan isi atau materi yang perlu dimuat pada desain.");
      return;
    }
    busy.current = true;
    setSending(true);
    setSubmissionError("");
    try {
      if (!submission.current) {
        const bytes = await getRandomBytesAsync(8);
        const accessCode = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
        submission.current = { id: randomUUID(), accessCode };
      }
      const credentials = submission.current;
      await sendDesignRequest({
        ...credentials, requesterName, contact, unit, designType, title,
        neededOn: `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`,
        brief, materialLink,
      }, attachments);
      setReceipt(credentials);
      setAttachments([]);
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : "Pengiriman gagal. Coba lagi.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  async function copyTrackingValue(label: string, value: string) {
    try {
      if (!await Clipboard.setStringAsync(value)) throw new Error("Clipboard unavailable");
      setCopyMessage(`${label} disalin.`);
    } catch {
      setCopyMessage(`Gagal menyalin ${label.toLowerCase()}. Pilih teks untuk menyalin secara manual.`);
    }
  }

  if (receipt) {
    return (
      <Screen className="gap-5">
        <Text className="text-2xl font-bold text-success">Permintaan terkirim</Text>
        <Text className="text-base text-ink">{title}</Text>
        <Text className="text-sm leading-5 text-muted">
          Simpan nomor permintaan dan kode akses. Tempel keduanya di Lihat status permintaan untuk memeriksa pengajuan ini.
        </Text>
        <View className="gap-4 rounded-xl bg-success-soft p-4">
          {[
            { label: "Nomor permintaan", value: receipt.id },
            { label: "Kode akses", value: receipt.accessCode },
          ].map(({ label, value }) => (
            <View key={label} className="gap-2">
              <Text className="text-base font-bold text-ink">{label}</Text>
              <Text className="text-base text-ink" selectable style={{ fontVariant: ["tabular-nums"] }}>{value}</Text>
              <AppButton variant="secondary" onPress={() => copyTrackingValue(label, value)}>
                Salin {label.toLowerCase()}
              </AppButton>
            </View>
          ))}
        </View>
        {copyMessage ? <Text accessibilityRole="alert" className="text-sm text-ink">{copyMessage}</Text> : null}
        <AppButton onPress={() => router.push("/status")}>Lihat status permintaan</AppButton>
        <AppButton variant="secondary" onPress={() => router.replace("/")}>Kembali ke Beranda</AppButton>
      </Screen>
    );
  }

  return (
    <Screen className="gap-6">
      <Pressable disabled={sending || picking} onPress={() => (step === 2 ? setStep(1) : goBackOrHome())}>
        <Text className="text-sm text-muted">‹ Kembali · Pemohon</Text>
      </Pressable>

      <View className="gap-2">
        <Text className="text-2xl font-bold text-ink">Permintaan desain</Text>
        <Text className="text-sm leading-6 text-muted">
          Langkah {step} dari 2 · {step === 1 ? "Identitas dan kebutuhan" : "Materi dan lampiran"}
        </Text>
      </View>

      {step === 1 ? (
        <View className="gap-5">
          <View className="gap-2 rounded-xl bg-info-soft p-4">
            <Text className="text-sm leading-5 text-muted">Isi kolom dengan data contoh untuk demo. Data yang sudah diisi pada kolom tersebut akan diganti.</Text>
            <AppButton variant="secondary" onPress={fillDemoData}>Isi data contoh</AppButton>
          </View>
          <Field error={errors?.requesterName} label="Nama pemohon" value={requesterName} onChangeText={setRequesterName} placeholder="Nama lengkap" />
          <Field
            error={errors?.contact}
            label="Kontak yang dapat dihubungi"
            value={contact}
            onChangeText={(value) => setContact(value.replace(/[^0-9+]/g, ""))}
            placeholder="08xxxxxxxxxx"
            keyboardType="phone-pad"
            maxLength={18}
          />
          <Field error={errors?.unit} label="Unit atau organisasi" value={unit} onChangeText={setUnit} placeholder="Program studi, unit, atau organisasi" />

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">Jenis desain</Text>
            <Pressable
              accessibilityRole="button"
              className={`min-h-12 justify-center rounded-xl border ${errors?.designType ? "border-danger" : "border-control"} bg-surface px-4 py-3`}
              onPress={() => setShowDesignTypes(true)}
            >
              <Text className={designType ? "text-base text-ink" : "text-base text-muted"}>
                {designType || "Pilih jenis desain"}
              </Text>
            </Pressable>
            {errors?.designType ? <Text accessibilityRole="alert" className="text-xs leading-5 text-danger">{errors.designType}</Text> : null}
          </View>

          <Field error={errors?.title} label="Judul permintaan" value={title} onChangeText={setTitle} placeholder="Contoh: Juara lomba olahraga" />

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">Tanggal kebutuhan</Text>
            <View className="flex-row gap-2">
              <View className="flex-1"><Field error={errors?.day} label="Tanggal" value={day} onChangeText={(v) => setDay(v.replace(/\D/g, ""))} placeholder="DD" keyboardType="number-pad" maxLength={2} /></View>
              <View className="flex-1"><Field error={errors?.month} label="Bulan" value={month} onChangeText={(v) => setMonth(v.replace(/\D/g, ""))} placeholder="MM" keyboardType="number-pad" maxLength={2} /></View>
              <View className="flex-[1.4]"><Field error={errors?.year} label="Tahun" value={year} onChangeText={(v) => setYear(v.replace(/\D/g, ""))} placeholder="YYYY" keyboardType="number-pad" maxLength={4} /></View>
            </View>
            {errors?.date ? <Text accessibilityRole="alert" className="text-xs leading-5 text-danger">{errors.date}</Text> : null}
          </View>

          <AppButton onPress={continueToMaterials}>Lanjut: isi materi</AppButton>
          <AppButton onPress={() => router.replace("/")} variant="secondary">Batal</AppButton>
        </View>
      ) : (
        <View className="gap-5">
          <View className="rounded-2xl border border-line bg-surface p-4">
            <Text className="text-sm font-semibold text-ink">{title}</Text>
            <Text className="mt-1 text-sm text-muted">{designType} · {day}/{month}/{year}</Text>
          </View>
          <Field
            label="Materi atau informasi untuk desain"
            value={brief}
            onChangeText={setBrief}
            placeholder="Tuliskan nama kegiatan, waktu, tempat, pihak yang terlibat, dan informasi penting lainnya."
            multiline
            editable={!sending}
            maxLength={2000}
            helper="Periksa kembali nama dan informasi sebelum mengirim."
          />
          <Field
            label="Tautan materi tambahan (opsional)"
            value={materialLink}
            onChangeText={setMaterialLink}
            placeholder="Tautan Google Drive atau sumber terkait"
            keyboardType="url"
            editable={!sending}
          />
          <View className="gap-3 rounded-xl bg-soft p-4">
            <Text className="text-sm font-medium text-ink">Lampiran berkas (opsional)</Text>
            <Text className="text-sm leading-5 text-muted">
              JPG, PNG, atau PDF. Maksimal 5 berkas, 10 MB per berkas, dan 25 MB total.
            </Text>
            {attachments.map(({ asset, size }) => (
              <View key={asset.uri} className="flex-row items-center gap-2 border-b border-line">
                <View className="flex-1 py-2">
                  <Text className="text-sm font-medium text-ink">{asset.name}</Text>
                  <Text className="text-xs text-muted">{(size / (1024 * 1024)).toFixed(2)} MB</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus ${asset.name}`}
                  className="min-h-12 justify-center px-2"
                  disabled={sending || picking}
                  onPress={() => {
                    setAttachments((current) => current.filter((item) => item.asset.uri !== asset.uri));
                    setAttachmentError("");
                  }}
                >
                  <Text className="text-sm font-semibold text-ink">Hapus</Text>
                </Pressable>
              </View>
            ))}
            {attachmentError ? <Text accessibilityRole="alert" className="text-sm text-danger">{attachmentError}</Text> : null}
            <AppButton variant="secondary" onPress={pickAttachments} disabled={picking || sending || attachments.length >= 5}>
              Tambah berkas
            </AppButton>
          </View>
          {submissionError ? <Text accessibilityRole="alert" className="text-sm text-danger">{submissionError}</Text> : null}
          <AppButton onPress={submitRequest} disabled={sending || picking}>
            {sending ? "Mengirim permintaan…" : "Kirim permintaan"}
          </AppButton>
          <AppButton onPress={() => setStep(1)} variant="secondary" disabled={sending || picking}>Kembali ke langkah 1</AppButton>
        </View>
      )}

      <Modal transparent animationType="fade" visible={showDesignTypes} onRequestClose={() => setShowDesignTypes(false)}>
        <View className="flex-1 justify-end bg-scrim/50">
          <View className="max-h-[82%] rounded-t-3xl bg-surface px-5 pb-8 pt-6">
            <Text className="text-xl font-bold text-ink">Pilih jenis desain</Text>
            <Text className="mb-4 mt-1 text-sm text-muted">Pilih kategori yang paling mendekati kebutuhan.</Text>
            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1, minHeight: 0 }}
              showsVerticalScrollIndicator
              persistentScrollbar
              keyboardShouldPersistTaps="handled"
            >
              {DESIGN_TYPES.map((option, index) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: designType === option }}
                  className={`min-h-12 justify-center py-2 pr-3 ${
                    index < DESIGN_TYPES.length - 1 ? "border-b border-line" : ""
                  }`}
                  key={option}
                  onPress={() => { setDesignType(option); setShowDesignTypes(false); }}
                >
                  <Text className="text-base text-ink">{option}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View className="mt-4">
              <AppButton onPress={() => setShowDesignTypes(false)} variant="secondary">Tutup</AppButton>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
