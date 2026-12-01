import { router } from "expo-router";
import { useState } from "react";
import { Alert, Modal, Pressable, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { Screen } from "@/components/Screen";
import { DESIGN_TYPES, type DesignType } from "@/src/lib/design-types";

export default function RequestScreen() {
  const [step, setStep] = useState<1 | 2>(1);
  const [showDesignTypes, setShowDesignTypes] = useState(false);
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

  function continueToMaterials() {
    const validDate =
      /^\d{1,2}$/.test(day) && /^\d{1,2}$/.test(month) && /^\d{4}$/.test(year);
    if (!requesterName.trim() || !contact.trim() || !unit.trim() || !designType || !title.trim()) {
      return Alert.alert("Data belum lengkap", "Lengkapi identitas pemohon dan kebutuhan desain terlebih dahulu.");
    }
    if (!validDate) return Alert.alert("Tanggal belum lengkap", "Isi tanggal kebutuhan dengan format tanggal, bulan, dan tahun.");
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return Alert.alert("Tanggal tidak valid", "Tanggal kebutuhan tidak sesuai kalender.");
    }
    setStep(2);
  }

  function submitRequest() {
    if (!brief.trim()) return Alert.alert("Materi belum diisi", "Jelaskan isi atau materi yang perlu dimuat pada desain.");
    Alert.alert(
      "Formulir sudah siap. Pengiriman akan aktif setelah layanan Supabase dan penyimpanan berkas dikonfigurasi."
    );
  }

  return (
    <Screen className="gap-6">
      <Pressable onPress={() => (step === 2 ? setStep(1) : router.back())}>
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
          <Field label="Nama pemohon" value={requesterName} onChangeText={setRequesterName} placeholder="Nama lengkap" />
          <Field
            label="Kontak yang dapat dihubungi"
            value={contact}
            onChangeText={(value) => setContact(value.replace(/[^0-9+]/g, ""))}
            placeholder="08xxxxxxxxxx"
            keyboardType="phone-pad"
            maxLength={18}
          />
          <Field label="Unit atau organisasi" value={unit} onChangeText={setUnit} placeholder="Program studi, unit, atau organisasi" />

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">Jenis desain</Text>
            <Pressable
              accessibilityRole="button"
              className="min-h-12 justify-center rounded-xl border border-line bg-white px-4 py-3"
              onPress={() => setShowDesignTypes(true)}
            >
              <Text className={designType ? "text-base text-ink" : "text-base text-muted"}>
                {designType || "Pilih jenis desain"}
              </Text>
            </Pressable>
          </View>

          <Field label="Judul permintaan" value={title} onChangeText={setTitle} placeholder="Contoh: Juara lomba olahraga" />

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">Tanggal kebutuhan</Text>
            <View className="flex-row gap-2">
              <View className="flex-1"><Field label="Tanggal" value={day} onChangeText={(v) => setDay(v.replace(/\D/g, ""))} placeholder="DD" keyboardType="number-pad" maxLength={2} /></View>
              <View className="flex-1"><Field label="Bulan" value={month} onChangeText={(v) => setMonth(v.replace(/\D/g, ""))} placeholder="MM" keyboardType="number-pad" maxLength={2} /></View>
              <View className="flex-[1.4]"><Field label="Tahun" value={year} onChangeText={(v) => setYear(v.replace(/\D/g, ""))} placeholder="YYYY" keyboardType="number-pad" maxLength={4} /></View>
            </View>
          </View>

          <AppButton onPress={continueToMaterials}>Lanjut: isi materi</AppButton>
          <AppButton onPress={() => router.replace("/")} variant="secondary">Batal</AppButton>
        </View>
      ) : (
        <View className="gap-5">
          <View className="rounded-2xl border border-line bg-white p-4">
            <Text className="text-sm font-semibold text-ink">{title}</Text>
            <Text className="mt-1 text-sm text-muted">{designType} · {day}/{month}/{year}</Text>
          </View>
          <Field
            label="Materi atau informasi untuk desain"
            value={brief}
            onChangeText={setBrief}
            placeholder="Tuliskan nama kegiatan, waktu, tempat, pihak yang terlibat, dan informasi penting lainnya."
            multiline
            maxLength={2000}
            helper="Periksa kembali nama dan informasi sebelum mengirim."
          />
          <Field
            label="Tautan materi tambahan (opsional)"
            value={materialLink}
            onChangeText={setMaterialLink}
            placeholder="Tautan Google Drive atau sumber terkait"
            keyboardType="url"
          />
          <View className="rounded-xl bg-soft p-4">
            <Text className="text-sm font-medium text-ink">Lampiran berkas</Text>
            <Text className="mt-1 text-sm leading-5 text-muted">
              Formulir menerima JPG, PNG, atau PDF. Batas awalnya 5 berkas, maksimal 10 MB per berkas dan 25 MB total. Pemilih berkas dan unggahan sedang disiapkan pada tahap backend.
            </Text>
          </View>
          <AppButton onPress={submitRequest}>Kirim permintaan</AppButton>
          <AppButton onPress={() => setStep(1)} variant="secondary">Kembali ke langkah 1</AppButton>
        </View>
      )}

      <Modal transparent animationType="fade" visible={showDesignTypes} onRequestClose={() => setShowDesignTypes(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[82%] rounded-t-3xl bg-white px-5 pb-8 pt-6">
            <Text className="text-xl font-bold text-ink">Pilih jenis desain</Text>
            <Text className="mb-4 mt-1 text-sm text-muted">Pilih kategori yang paling mendekati kebutuhan.</Text>
            <View className="gap-1">
              {DESIGN_TYPES.map((option) => (
                <Pressable
                  accessibilityRole="button"
                  className="min-h-11 justify-center border-b border-line py-2"
                  key={option}
                  onPress={() => { setDesignType(option); setShowDesignTypes(false); }}
                >
                  <Text className="text-base text-ink">{option}</Text>
                </Pressable>
              ))}
            </View>
            <AppButton onPress={() => setShowDesignTypes(false)} variant="secondary">Tutup</AppButton>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
