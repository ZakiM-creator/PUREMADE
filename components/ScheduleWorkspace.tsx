import * as DocumentPicker from "expo-document-picker";
import { useCallback, useEffect, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { AppButton } from "@/components/AppButton";
import { Field } from "@/components/Field";
import { validWeeklyInterval } from "@/src/lib/schedule-conflicts";
import { currentUser, days, documentUrl, loadSchedules, removeRow, saveClass, saveDuty, saveSettings, uploadScheduleDocument, type ClassEntry, type Duty } from "@/src/lib/team-schedules";

type Data = Awaited<ReturnType<typeof loadSchedules>>;
const emptyData: Data = { members: [], settings: [], classes: [], duties: [], documents: [] };
const time = (s: string) => s.slice(0, 5).replace(":", ".");
const normal = (s: string) => s.trim().replace(".", ":");
function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function ScheduleWorkspace({ isAdmin }: { isAdmin: boolean }) {
  const [data, setData] = useState<Data>(emptyData);
  const [user, setUser] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [semester, setSemester] = useState("");
  const [course, setCourse] = useState("");
  const [day, setDay] = useState(1);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [editingClass, setEditingClass] = useState<ClassEntry | null>(null);
  const [member, setMember] = useState("");
  const [dutyDate, setDutyDate] = useState("");
  const [dutyStart, setDutyStart] = useState("");
  const [dutyEnd, setDutyEnd] = useState("");
  const [notes, setNotes] = useState("");
  const [editingDuty, setEditingDuty] = useState<Duty | null>(null);
  const [semesterOpen, setSemesterOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [classFormOpen, setClassFormOpen] = useState(false);
  const [dutyFormOpen, setDutyFormOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [choice, setChoice] = useState<"day" | "member" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ table: "schedule_classes" | "schedule_duties"; id: string } | null>(null);

  const reload = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [next, id] = await Promise.all([loadSchedules(), currentUser()]);
      setData(next); setUser(id);
      const own = next.settings.find((s) => s.user_id === id);
      setSemester(own ? String(own.active_semester) : "");
    } catch (e) { setError(e instanceof Error ? e.message : "Jadwal belum dapat dimuat."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(reload); }, [reload]);
  const ownSettings = data.settings.find((s) => s.user_id === user);
  const myDocuments = data.documents.filter((d) => d.user_id === user && d.semester === ownSettings?.active_semester);
  const myClasses = data.classes.filter((c) => c.user_id === user && c.semester === ownSettings?.active_semester);
  const activeClasses = data.classes.filter((c) => data.settings.some((s) => s.user_id === c.user_id && s.active_semester === c.semester));
  const nameOf = (id: string) => data.members.find((m) => m.auth_user_id === id)?.display_name ?? "Anggota tidak aktif";

  async function action(fn: () => Promise<void>, message: string) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await fn(); await reload(); setNotice(message); }
    catch (e) { setError(e instanceof Error ? e.message : "Tindakan belum berhasil."); }
    finally { setBusy(false); }
  }
  function validSemester() {
    const n = Number(semester);
    if (!/^\d{1,2}$/.test(semester) || n < 1 || n > 14) throw new Error("Isi semester aktif dengan angka 1 sampai 14.");
    return n;
  }
  function clearClass() { setEditingClass(null); setCourse(""); setDay(1); setStart(""); setEnd(""); }
  function clearDuty() { setEditingDuty(null); setMember(""); setDutyDate(""); setDutyStart(""); setDutyEnd(""); setNotes(""); }

  async function submitClass() {
    await action(async () => {
      const sem = validSemester();
      if (!ownSettings || ownSettings.active_semester !== sem) throw new Error("Simpan semester aktif terlebih dahulu.");
      if (!course.trim() || !validWeeklyInterval({ day, start, end })) throw new Error("Isi mata kuliah dan jam yang valid (JJ.MM), dengan jam selesai setelah jam mulai.");
      await saveSettings(user, sem, false);
      await saveClass({ user_id: user, semester: sem, course: course.trim(), day, start_time: normal(start), end_time: normal(end) }, editingClass?.id);
      clearClass();
    }, "Jadwal kuliah disimpan. Periksa kembali lalu tandai lengkap.");
  }
  async function submitDuty() {
    await action(async () => {
      const date = parseDate(dutyDate);
      const weekday = date ? (date.getUTCDay() || 7) : 0;
      if (!member || !date || !validWeeklyInterval({ day: weekday, start: dutyStart, end: dutyEnd })) throw new Error("Pilih anggota dan isi tanggal YYYY-MM-DD serta jam mulai dan selesai yang valid.");
      await saveDuty({ user_id: member, duty_date: dutyDate, start_time: normal(dutyStart), end_time: normal(dutyEnd), notes: notes.trim() }, editingDuty?.id);
      clearDuty();
    }, "Jadwal piket disimpan.");
  }
  const openDocument = (path: string) => action(async () => { await Linking.openURL(await documentUrl(path)); }, "Berkas dibuka.");
  if (loading && !user) return <Text className="text-muted">Memuat jadwal…</Text>;

  return <View className="gap-4">
    {error ? <Text accessibilityRole="alert" className="text-danger">{error}</Text> : null}
    {notice ? <Text accessibilityRole="alert" className="text-success">{notice}</Text> : null}
    <Pressable accessibilityRole="button" disabled={busy} onPress={reload} className="self-end px-2 py-2"><Text className="text-sm font-semibold text-muted">{loading ? "Memuat…" : "↻  Muat ulang"}</Text></Pressable>
    {!isAdmin ? <Card title="Jadwal kuliah saya">
      <Text className="text-sm text-muted">{ownSettings ? `Semester ${ownSettings.active_semester} · ${ownSettings.is_complete ? "Jadwal manual lengkap" : "Jadwal manual belum dikonfirmasi"}` : "Atur semester untuk mulai mengisi jadwal."}</Text>
      <Disclosure title="Semester aktif" detail={ownSettings ? `Semester ${ownSettings.active_semester}` : "Belum diatur"} open={semesterOpen} onPress={() => setSemesterOpen(!semesterOpen)}>
      <Field label="Semester aktif" value={semester} onChangeText={setSemester} keyboardType="number-pad" placeholder="Contoh: 5" maxLength={2} />
      <AppButton variant="secondary" disabled={busy} onPress={() => action(async () => { const sem = validSemester(); await saveSettings(user, sem, ownSettings?.active_semester === sem ? ownSettings.is_complete : false); clearClass(); }, "Semester aktif disimpan.")}>Simpan semester aktif</AppButton>
      </Disclosure>
      <Disclosure title="Berkas jadwal" detail={myDocuments.length ? `${myDocuments.length} berkas` : "JPG, PNG, atau PDF"} open={documentOpen} onPress={() => setDocumentOpen(!documentOpen)}>
      <Text className="text-sm text-muted">Berkas diperiksa admin secara manual, tanpa pemeriksaan bentrok otomatis.</Text>
      {myDocuments.map((d) => <AppButton key={d.id} variant="secondary" disabled={busy} onPress={() => openDocument(d.file_path)}>Buka {d.file_name}</AppButton>)}
      <AppButton variant="secondary" disabled={busy || !ownSettings} onPress={() => action(async () => { if (!ownSettings) return; const picked = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/jpeg", "image/png"], copyToCacheDirectory: true }); if (!picked.canceled) await uploadScheduleDocument(user, ownSettings.active_semester, picked.assets[0]); }, "Pemilihan dokumen selesai.")}>Unggah JPG, PNG, atau PDF</AppButton>
      </Disclosure>
      <View className="mt-2 gap-3 border-t border-line pt-4">
      <Text className="font-semibold text-ink">Mata kuliah</Text>
      <Text className="text-sm text-muted">Jadwal manual digunakan untuk memeriksa bentrok secara otomatis.</Text>
      <AppButton variant="secondary" disabled={busy || !ownSettings} onPress={() => action(async () => { if (!ownSettings) return; await saveSettings(user, ownSettings.active_semester, !ownSettings.is_complete); }, ownSettings?.is_complete ? "Jadwal ditandai belum lengkap." : "Jadwal ditandai lengkap.")}>{ownSettings?.is_complete ? "Tandai belum lengkap" : "Konfirmasi jadwal manual lengkap"}</AppButton>
      {myClasses.map((c) => <View key={c.id} className="gap-2 rounded-xl bg-soft p-3"><Text className="font-semibold text-ink">{c.course}</Text><Text className="text-muted">{days[c.day - 1]} · {time(c.start_time)}–{time(c.end_time)}</Text><AppButton variant="secondary" disabled={busy} onPress={() => { setClassFormOpen(true); setEditingClass(c); setCourse(c.course); setDay(c.day); setStart(time(c.start_time)); setEnd(time(c.end_time)); }}>Ubah</AppButton><AppButton variant="danger" disabled={busy} onPress={() => setConfirmDelete({ table: "schedule_classes", id: c.id })}>Hapus</AppButton></View>)}
      {myClasses.length === 0 ? <Text className="text-sm text-muted">Belum ada mata kuliah pada semester aktif.</Text> : null}
      <Disclosure title={editingClass ? "Ubah mata kuliah" : "Tambah mata kuliah"} open={classFormOpen} onPress={() => setClassFormOpen(!classFormOpen)}>
      <Field label="Mata kuliah" value={course} onChangeText={setCourse} maxLength={150} />
      <Choice label="Hari" value={days[day - 1]} onPress={() => setChoice("day")} />
      <Field label="Jam mulai" value={start} onChangeText={setStart} placeholder="09.00" maxLength={5} />
      <Field label="Jam selesai" value={end} onChangeText={setEnd} placeholder="10.40" maxLength={5} />
      <AppButton disabled={busy || !ownSettings} onPress={submitClass}>{editingClass ? "Simpan perubahan" : "Tambah jadwal"}</AppButton>
      {editingClass ? <AppButton variant="plain" onPress={clearClass}>Batal ubah</AppButton> : null}
      </Disclosure>
      <Text className="text-sm text-muted">Tidak ada kuliah? Jadwal kosong juga dapat dikonfirmasi.</Text>
      </View>
    </Card> : null}
    {isAdmin ? <Disclosure title="Susun jadwal piket" detail="Tambah atau ubah piket" open={dutyFormOpen} onPress={() => setDutyFormOpen(!dutyFormOpen)}>
      <Choice label="Anggota" value={member ? nameOf(member) : "Pilih anggota"} onPress={() => setChoice("member")} />
      {member && data.documents.some((d) => d.user_id === member && data.settings.some((s) => s.user_id === member && s.active_semester === d.semester)) ? <Text className="rounded-lg bg-warning-soft p-3 text-warning">Anggota memiliki berkas jadwal. Buka dan periksa berkas di bagian ketersediaan tim sebelum menyimpan piket.</Text> : null}
      <Field label="Tanggal piket" value={dutyDate} onChangeText={setDutyDate} placeholder="YYYY-MM-DD" maxLength={10} />
      <Field label="Jam mulai" value={dutyStart} onChangeText={setDutyStart} placeholder="09.00" maxLength={5} />
      <Field label="Jam selesai" value={dutyEnd} onChangeText={setDutyEnd} placeholder="12.00" maxLength={5} />
      <Field label="Catatan (opsional)" value={notes} onChangeText={setNotes} maxLength={300} />
      <AppButton disabled={busy} onPress={submitDuty}>{editingDuty ? "Simpan perubahan piket" : "Tambah piket"}</AppButton>
      {editingDuty ? <AppButton variant="plain" onPress={clearDuty}>Batal ubah</AppButton> : null}
    </Disclosure> : null}
    <Card title="Jadwal piket">
      {data.duties.length === 0 ? <Text className="text-muted">Belum ada jadwal piket.</Text> : data.duties.map((d) => {
        const date = parseDate(d.duty_date); const weekday = date ? date.getUTCDay() || 7 : 0;
        const setting = data.settings.find((s) => s.user_id === d.user_id);
        const hasDocument = data.documents.some((doc) => doc.user_id === d.user_id && doc.semester === setting?.active_semester);
        const clash = activeClasses.some((c) => c.user_id === d.user_id && c.day === weekday && c.start_time < d.end_time && d.start_time < c.end_time);
        return <View key={d.id} className="gap-2 rounded-xl bg-soft p-3"><Text className="font-semibold text-ink">{nameOf(d.user_id)} · {d.duty_date}</Text><Text className="text-muted">{time(d.start_time)}–{time(d.end_time)}{d.notes ? ` · ${d.notes}` : ""}</Text>{clash || !setting?.is_complete || hasDocument ? <Text className={`rounded-lg p-3 ${clash ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning"}`}>{clash ? "Bentrok dengan jadwal kuliah saat ini." : hasDocument ? "Periksa berkas jadwal secara manual untuk memastikan tidak bentrok." : "Jadwal kuliah belum lengkap; periksa kembali piket."}</Text> : null}{isAdmin ? <><AppButton variant="secondary" disabled={busy} onPress={() => { setDutyFormOpen(true); setEditingDuty(d); setMember(d.user_id); setDutyDate(d.duty_date); setDutyStart(time(d.start_time)); setDutyEnd(time(d.end_time)); setNotes(d.notes); }}>Ubah piket</AppButton><AppButton variant="danger" disabled={busy} onPress={() => setConfirmDelete({ table: "schedule_duties", id: d.id })}>Hapus piket</AppButton></> : null}</View>;
      })}
      <Text className="text-sm text-muted">Jadwal ini adalah rencana kehadiran, bukan bukti absensi.</Text>
    </Card>
    <Disclosure title="Ketersediaan tim" detail={`${data.members.length} anggota`} open={teamOpen} onPress={() => setTeamOpen(!teamOpen)}>
      {data.members.map((m) => { const setting = data.settings.find((s) => s.user_id === m.auth_user_id); const classes = activeClasses.filter((c) => c.user_id === m.auth_user_id); const hasDocument = data.documents.some((d) => d.user_id === m.auth_user_id && d.semester === setting?.active_semester); return <View key={m.auth_user_id} className="gap-2 rounded-xl bg-soft p-3"><Text className="font-semibold text-ink">{m.display_name}</Text><Text className={hasDocument || !setting?.is_complete ? "text-warning" : "text-success"}>{setting ? `Semester ${setting.active_semester} · ${hasDocument ? "Berkas tersedia; periksa manual" : setting.is_complete ? "Jadwal manual lengkap" : "Belum lengkap"}` : "Belum mengisi jadwal"}</Text>{classes.map((c) => <Text key={c.id} className="text-muted">{days[c.day - 1]} {time(c.start_time)}–{time(c.end_time)} · {c.course}</Text>)}{data.documents.filter((d) => d.user_id === m.auth_user_id && d.semester === setting?.active_semester).map((d) => <AppButton key={d.id} variant="secondary" disabled={busy} onPress={() => openDocument(d.file_path)}>Buka {d.file_name}</AppButton>)}</View>; })}
      <Text className="text-sm text-muted">Berkas jadwal tidak dibaca otomatis. Periksa berkas sebelum menentukan piket; jadwal yang belum tersedia tidak dianggap sebagai waktu bebas.</Text>
    </Disclosure>
    <Modal transparent visible={choice !== null} animationType="fade" onRequestClose={() => setChoice(null)}><View className="flex-1 justify-center bg-scrim/50 px-6"><View className="rounded-2xl bg-surface p-5" style={{ maxHeight: "80%" }}><Text className="mb-3 text-lg font-semibold">{choice === "day" ? "Pilih hari" : "Pilih anggota"}</Text><ScrollView>{(choice === "day" ? days.map((label, i) => ({ label, value: String(i + 1) })) : data.members.map((m) => ({ label: m.display_name, value: m.auth_user_id }))).map((item) => <Pressable key={item.value} accessibilityRole="button" className="min-h-12 justify-center border-b border-line" onPress={() => { if (choice === "day") setDay(Number(item.value)); else setMember(item.value); setChoice(null); }}><Text>{item.label}</Text></Pressable>)}</ScrollView><AppButton variant="plain" onPress={() => setChoice(null)}>Tutup</AppButton></View></View></Modal>
    <Modal transparent visible={confirmDelete !== null} animationType="fade" onRequestClose={() => setConfirmDelete(null)}><View className="flex-1 justify-center bg-scrim/50 px-6"><View className="gap-4 rounded-2xl bg-surface p-5"><Text className="text-lg font-semibold">Hapus jadwal ini?</Text><AppButton variant="danger" disabled={busy} onPress={() => { if (!confirmDelete) return; void action(async () => { if (confirmDelete.table === "schedule_classes" && ownSettings) await saveSettings(user, ownSettings.active_semester, false); await removeRow(confirmDelete.table, confirmDelete.id); setConfirmDelete(null); }, "Jadwal dihapus."); }}>Ya, hapus</AppButton><AppButton variant="secondary" onPress={() => setConfirmDelete(null)}>Batal</AppButton></View></View></Modal>
  </View>;
}
function Card({ title, children }: { title: string; children: React.ReactNode }) { return <View className="gap-3 rounded-2xl border border-line bg-surface p-5"><Text accessibilityRole="header" className="text-lg font-semibold text-ink">{title}</Text>{children}</View>; }
function Choice({ label, value, onPress }: { label: string; value: string; onPress: () => void }) { return <View className="gap-2"><Text className="text-sm font-medium text-ink">{label}</Text><Pressable accessibilityRole="button" onPress={onPress} className="min-h-12 justify-center rounded-xl border border-line px-4"><Text className="text-ink">{value} ⌄</Text></Pressable></View>; }


function Disclosure({ title, detail, open, onPress, children }: { title: string; detail?: string; open: boolean; onPress: () => void; children: React.ReactNode }) {
  return <View className="rounded-2xl border border-line bg-surface">
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} className="min-h-16 flex-row items-center justify-between gap-3 px-4 py-3">
      <View className="flex-1 gap-1"><Text className="font-semibold text-ink">{title}</Text>{detail ? <Text className="text-sm text-muted">{detail}</Text> : null}</View>
      <Text className="text-lg text-muted">{open ? "−" : "+"}</Text>
    </Pressable>
    {open ? <View className="gap-3 border-t border-line p-4">{children}</View> : null}
  </View>;
}
