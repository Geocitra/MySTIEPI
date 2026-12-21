import { LecturerAttendanceTab } from '../../../components/lecturer/LecturerAttendanceTab';
import { LecturerDiscussionTab } from '../../../components/lecturer/LecturerDiscussionTab';
import { LecturerExamTab } from '../../../components/lecturer/LecturerExamTab';
import { useLecturerClassContext } from '../LecturerClassLayout';

export function LecturerAttendanceSection() {
  const { kelasId, sesiList, refreshBaseData, setError, setNotice } = useLecturerClassContext();
  return (
    <LecturerAttendanceTab
      kelasId={kelasId}
      sesiList={sesiList}
      onRefreshClass={refreshBaseData}
      onError={setError}
      onNotice={setNotice}
    />
  );
}

export function LecturerDiscussionSection() {
  const { kelasId, setError, setNotice } = useLecturerClassContext();
  return <LecturerDiscussionTab kelasId={kelasId} onError={setError} onNotice={setNotice} />;
}

export function LecturerExamSection() {
  const { kelasId, kelas, setError, setNotice } = useLecturerClassContext();
  if (!kelas) return null;
  return (
    <LecturerExamTab
      kelasId={kelasId}
      mataKuliahId={kelas.mataKuliah.id}
      mode="ujian"
      onError={setError}
      onNotice={setNotice}
    />
  );
}

export function LecturerBankSoalSection() {
  const { kelasId, kelas, setError, setNotice } = useLecturerClassContext();
  if (!kelas) return null;
  return (
    <LecturerExamTab
      kelasId={kelasId}
      mataKuliahId={kelas.mataKuliah.id}
      mode="bank_soal"
      onError={setError}
      onNotice={setNotice}
    />
  );
}
