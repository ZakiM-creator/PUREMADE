import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";

import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { TeamPage } from "@/components/TeamPage";

const semesters = ["3", "4", "5", "6", "7"];
const weekdays = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

type ChoiceField = "semester" | "day" | null;

export default function ClassScheduleScreen() {
  return (
    <TeamPage title="Jadwal kuliah saya" active="Jadwal" requiredRole="member">
      <ClassScheduleForm />
    </TeamPage>
  );
}

function ClassScheduleForm() {
  const [semester, setSemester] = useState("");
  const [course, setCourse] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [choiceField, setChoiceField] = useState<ChoiceField>(null);

  const options = choiceField === "semester" ? semesters : weekdays;
  const selectedValue = choiceField === "semester" ? semester : day;

  function saveSchedule() {
    if (!semester || !course.trim() || !day || !start.trim() || !end.trim()) {
      Alert.alert("Data belum lengkap", "Isi semester, mata kuliah, hari, jam mulai, dan jam selesai.");
      return;
    }

    Alert.alert(
      "Jadwal belum tersimpan",
      "Formulir sudah lengkap. Penyimpanan jadwal ke Supabase akan diaktifkan setelah tabel jadwal disiapkan."
    );
  }

  return (
    <>
      <View className="gap-5">
        <ChoiceFieldControl label="Semester" value={semester ? `Semester ${semester}` : "Pilih semester"} onPress={() => setChoiceField("semester")} />
        <Field label="Mata kuliah" value={course} onChangeText={setCourse} placeholder="Masukkan nama mata kuliah" />
        <ChoiceFieldControl label="Hari" value={day || "Pilih hari"} onPress={() => setChoiceField("day")} />
        <Field label="Jam mulai" value={start} onChangeText={setStart} placeholder="Contoh: 09.00" keyboardType="decimal-pad" maxLength={5} helper="Masukkan jam secara manual dengan format JJ.MM." />
        <Field label="Jam selesai" value={end} onChangeText={setEnd} placeholder="Contoh: 10.40" keyboardType="decimal-pad" maxLength={5} helper="Masukkan jam secara manual dengan format JJ.MM." />
        <View className="rounded-xl bg-soft p-4">
          <Text className="text-sm leading-6 text-muted">Isi hari dan jam agar admin dapat memeriksa bentrok dengan jadwal piket.</Text>
        </View>
        <AppButton onPress={saveSchedule}>Simpan jadwal</AppButton>
      </View>

      <Modal animationType="fade" transparent visible={choiceField !== null} onRequestClose={() => setChoiceField(null)}>
        <View className="flex-1 justify-center bg-black/40 px-6">
          <View className="rounded-2xl bg-white p-5" style={{ maxHeight: "80%" }}>
            <Text accessibilityRole="header" className="mb-4 text-lg font-semibold text-ink">
              {choiceField === "semester" ? "Pilih semester" : "Pilih hari"}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {options.map((option) => {
                const label = choiceField === "semester" ? `Semester ${option}` : option;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedValue === option }}
                    className={`mb-2 min-h-12 justify-center rounded-xl border px-4 ${selectedValue === option ? "border-brand bg-soft" : "border-line bg-white"}`}
                    key={option}
                    onPress={() => {
                      if (choiceField === "semester") setSemester(option);
                      else setDay(option);
                      setChoiceField(null);
                    }}
                  >
                    <Text className="text-base text-ink">{label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable accessibilityRole="button" className="mt-3 min-h-11 items-center justify-center" onPress={() => setChoiceField(null)}>
              <Text className="text-sm font-medium text-muted">Tutup</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function ChoiceFieldControl({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <Pressable accessibilityRole="button" className="h-12 flex-row items-center justify-between rounded-xl border border-line bg-white px-4" onPress={onPress}>
        <Text className="text-base text-ink">{value}</Text>
        <Text className="text-sm text-muted">⌄</Text>
      </Pressable>
    </View>
  );
}
